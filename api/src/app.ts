// Locci Drive API: a Hono app running as a Locci Function (WASM).
//
// The browser never sees a storage credential. This function holds the
// bucket's S3 key and hands out short-lived presigned URLs; the file bytes go
// straight from the browser to s3.locci.cloud (the bucket's CORS origins allow
// that). The file list is a KV index kept by a Locci Storage trigger, which
// POSTs to /events/storage whenever an object is created or deleted, however
// it was written.
//
// Users sign in with email and password; the session is a JWT in an HttpOnly
// cookie. Each user's objects live under u/<userId>/ and the server adds that
// prefix itself, so nobody can reach another user's files. The web app calls
// this API through a same-origin proxy (/api), so the cookie is first-party.

import { serve } from "@locci/functions/hono";
import { config, env, kv } from "@locci/functions";
import { verifyLocciSignature, type BucketEvent } from "@locci/storage/events";
import { AwsClient } from "aws4fetch";
import { Hono, type Context } from "hono";
import {
  type AuthEnv,
  checkPassword,
  createUser,
  deleteUser,
  endSession,
  normalizeEmail,
  requireUser,
  startSession,
} from "./auth";
import { filePrefix, indexChange, objectUrl, parseListObjects, userObjectKey, validKey, type DriveFile } from "./drive";
import { current, recordFailure, retryAfter } from "./limit";

// REQUIRED: the component build resolves this symbol against the WIT world.
export { incomingHandler } from "@locci/functions/hono";

const UPLOAD_TTL = 5 * 60;
const DOWNLOAD_TTL = 5 * 60;

/** `locci-functions env set` value, else the [env] table, else the fallback. */
function cfg(key: string, fallback = ""): string {
  let v: string | null | undefined;
  try {
    v = config.get(key);
  } catch {
    v = null;
  }
  if (!v) v = env[key];
  return v || fallback;
}

function jwtSecret(): string {
  const s = cfg("JWT_SECRET");
  if (s.length < 32) throw new Error("JWT_SECRET must be set (32+ characters)");
  return s;
}

function s3() {
  return {
    client: new AwsClient({
      accessKeyId: cfg("AWS_ACCESS_KEY_ID"),
      secretAccessKey: cfg("AWS_SECRET_ACCESS_KEY"),
      region: cfg("AWS_REGION", "us-east-1"),
      service: "s3",
    }),
    url: (key: string) => objectUrl(cfg("S3_ENDPOINT", "https://s3.locci.cloud"), cfg("S3_BUCKET"), key),
  };
}

async function presign(method: "PUT" | "GET", key: string, ttl: number, contentType?: string) {
  const { client, url } = s3();
  const signed = await client.sign(`${url(key)}?X-Amz-Expires=${ttl}`, {
    method,
    // Signed, so the upload must declare the type it was presigned for.
    headers: contentType ? { "content-type": contentType } : undefined,
    // allHeaders: aws4fetch skips content-type by default, which would let a
    // client presign for text/plain and upload text/html.
    aws: { signQuery: true, allHeaders: true },
  });
  return signed.url;
}

// kv.delete answers 500 for a key that is not there, so delete only what
// exists: the trigger's delete event usually lands after DELETE /files did it.
async function forget(key: string) {
  if (await kv.get(key)) await kv.delete(key);
}

const app = new Hono<AuthEnv>();

// The jco Hono adapter aborts on a body-less Response. Give every body-less
// reply an empty body (204/304 cannot carry one).
app.use("*", async (c, next) => {
  await next();
  if (c.res.body === null) {
    const status = c.res.status === 204 || c.res.status === 304 ? 200 : c.res.status;
    c.res = new Response("", { status, headers: c.res.headers });
  }
});

app.get("/", (c) => c.json({ name: "Locci Drive API", health: "/health" }));
app.get("/health", (c) => c.json({ ok: true }));

// ── Accounts ────────────────────────────────────────────────────────────────

async function credentials(c: { req: { json: () => Promise<unknown> } }) {
  const body = (await c.req.json().catch(() => ({}))) as { email?: unknown; password?: unknown };
  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  return { email, password };
}

app.post("/auth/signup", async (c) => {
  const { email, password } = await credentials(c);
  if (!email) return c.json({ error: "Enter a valid email" }, 400);
  if (password.length < 8 || password.length > 200) {
    return c.json({ error: "Use a password of at least 8 characters" }, 400);
  }
  const user = await createUser(email, password);
  if (!user) return c.json({ error: "That email already has an account" }, 409);
  await startSession(c, user, jwtSecret());
  return c.json({ email: user.email }, 201);
});

/**
 * Check a password with the failed-login lockout: the user, or the 401/429 to send.
 * shortcut: counted per email only (the client IP is not trustworthy behind the proxy), so an attacker can lock an account out for one window.
 */
async function passwordCheck(c: Context, email: string, password: string) {
  const failKey = `fail:${email}`;
  const now = Date.now();
  const failures = current(await kv.get(failKey), now);
  const wait = retryAfter(failures, now);
  if (wait > 0) {
    c.header("Retry-After", String(wait));
    return { denied: c.json({ error: `Too many attempts. Try again in ${Math.ceil(wait / 60)} min` }, 429) };
  }
  const user = await checkPassword(email, password);
  if (!user) {
    await kv.set(failKey, JSON.stringify(recordFailure(failures, now)));
    return { denied: c.json({ error: "Wrong email or password" }, 401) };
  }
  if (failures) await forget(failKey);
  return { user };
}

app.post("/auth/login", async (c) => {
  const { email, password } = await credentials(c);
  if (!email || !password) return c.json({ error: "Wrong email or password" }, 401);
  const { user, denied } = await passwordCheck(c, email, password);
  if (!user) return denied;
  await startSession(c, user, jwtSecret());
  return c.json({ email: user.email });
});

app.post("/auth/logout", (c) => {
  endSession(c);
  return c.json({ ok: true });
});

const signedIn = requireUser(jwtSecret);

app.get("/auth/me", signedIn, (c) => c.json({ email: c.get("email") }));

// DELETE /auth/account { password }: removes the account, every object under
// its prefix, and its file index. Asks for the password again, so a session
// alone cannot do it.
app.delete("/auth/account", signedIn, async (c) => {
  const email = c.get("email");
  const userId = c.get("userId");
  const { password } = await credentials(c);
  if (!password) return c.json({ error: "Enter your password to delete your account" }, 400);
  const { user, denied } = await passwordCheck(c, email, password);
  if (!user) return denied;
  if (user.id !== userId) return c.json({ error: "account no longer exists" }, 401);

  // Objects first, from the bucket itself: the index can lag behind uploads.
  const { client, url } = s3();
  const prefix = userObjectKey(userId, "");
  let token: string | null = null;
  do {
    const list = new URL(url(""));
    list.searchParams.set("list-type", "2");
    list.searchParams.set("prefix", prefix);
    if (token) list.searchParams.set("continuation-token", token);
    const res = await client.fetch(list.toString());
    if (!res.ok) return c.json({ error: `Storage answered ${res.status} listing your files` }, 502);
    const page = parseListObjects(await res.text());
    for (const key of page.keys) {
      const del = await client.fetch(url(key), { method: "DELETE" });
      if (!del.ok && del.status !== 404) return c.json({ error: `Storage answered ${del.status} deleting ${key}` }, 502);
    }
    token = page.next;
  } while (token);

  const index = filePrefix(userId);
  for (const k of (await kv.list()).filter((k) => k.startsWith(index))) await forget(k);
  await deleteUser(email);
  await forget(`fail:${email}`);
  endSession(c);
  return c.json({ ok: true });
});

// ── Files (the signed-in user's only) ───────────────────────────────────────

// GET /generate-presigned-url?filename=&contentType=
app.get("/generate-presigned-url", signedIn, async (c) => {
  const filename = c.req.query("filename") ?? "";
  const contentType = c.req.query("contentType") || "application/octet-stream";
  if (!validKey(filename)) return c.json({ success: false, message: "Invalid filename" }, 400);
  const url = await presign("PUT", userObjectKey(c.get("userId"), filename), UPLOAD_TTL, contentType);
  return c.json({ success: true, message: "Pre-signed URL generated!", data: { url, contentType } });
});

// GET /check-file-upload/:filename (200 once the trigger has indexed it)
app.get("/check-file-upload/:filename", signedIn, async (c) => {
  const filename = c.req.param("filename");
  const found = await kv.get(filePrefix(c.get("userId")) + filename);
  if (!found) return c.json({ success: false, message: `File '${filename}' not found!` }, 404);
  return c.json({ success: true, message: `Filename '${filename}' exists!`, data: { filename } });
});

// GET /get-files: { [bucket]: DriveFile[] }, newest first.
app.get("/get-files", signedIn, async (c) => {
  const prefix = filePrefix(c.get("userId"));
  // shortcut: lists every KV key then reads each file; fine for a demo drive, keep one index key per user past a few hundred files.
  const keys = (await kv.list()).filter((k) => k.startsWith(prefix));
  const files = (await Promise.all(keys.map((k) => kv.get(k))))
    .filter((v): v is string => !!v)
    .map((v) => JSON.parse(v) as DriveFile)
    .sort((a, b) => b.lastModified.localeCompare(a.lastModified));
  return c.json({ [cfg("S3_BUCKET")]: files });
});

// GET /generate-download-url?object=
app.get("/generate-download-url", signedIn, async (c) => {
  const object = c.req.query("object") ?? "";
  if (!validKey(object)) return c.json({ success: false, message: "Invalid object" }, 400);
  return c.json({ url: await presign("GET", userObjectKey(c.get("userId"), object), DOWNLOAD_TTL) });
});

// DELETE /files/:filename. The trigger drops it from the index too; doing it
// here as well keeps the list right if the UI refreshes first.
app.delete("/files/:filename", signedIn, async (c) => {
  const filename = c.req.param("filename");
  if (!validKey(filename)) return c.json({ success: false, message: "Invalid filename" }, 400);
  const { client, url } = s3();
  const res = await client.fetch(url(userObjectKey(c.get("userId"), filename)), { method: "DELETE" });
  if (!res.ok && res.status !== 404) {
    return c.json({ success: false, message: `Storage answered ${res.status}` }, 502);
  }
  await forget(filePrefix(c.get("userId")) + filename);
  return c.json({ success: true, data: { filename } });
});

// ── Locci Storage trigger deliveries (signed, no session) ───────────────────

app.post("/events/storage", async (c) => {
  const raw = await c.req.text();
  const ok = await verifyLocciSignature(cfg("TRIGGER_SECRET"), c.req.header("Locci-Signature"), raw);
  if (!ok) return c.json({ error: "bad signature" }, 401);
  const change = indexChange(JSON.parse(raw) as BucketEvent);
  if (change?.op === "set") await kv.set(change.key, JSON.stringify(change.file));
  if (change?.op === "delete") await forget(change.key);
  return c.json({ ok: true });
});

app.notFound((c) => c.json({ error: "not found", path: c.req.path }, 404));

app.onError((err, c) => {
  console.error(`${c.req.method} ${c.req.path}: ${err.message}`);
  return c.json({ error: "Something went wrong" }, 500);
});

// serve() is typed for a plain Hono; the extra context variables do not matter to it.
serve(app as unknown as Hono);
