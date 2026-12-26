// Locci Drive API: a Hono app running as a Locci Function (WASM).
//
// The browser never sees a storage credential. This function holds the
// bucket's S3 key and hands out short-lived presigned URLs; the file bytes go
// straight from the browser to s3.locci.cloud (the bucket's CORS origins allow
// that). The file list is a KV index kept by a Locci Storage trigger, which
// POSTs to /events/storage whenever an object is created or deleted, however
// it was written.

import { serve } from "@locci/functions/hono";
import { config, env, kv } from "@locci/functions";
import { verifyLocciSignature, type BucketEvent } from "@locci/storage/events";
import { AwsClient } from "aws4fetch";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { FILE_PREFIX, indexChange, objectUrl, validKey, type DriveFile } from "./drive";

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

const app = new Hono();

// The jco Hono adapter aborts on a body-less Response, and a CORS preflight is
// one. Give every body-less reply an empty body (204/304 cannot carry one).
app.use("*", async (c, next) => {
  await next();
  if (c.res.body === null) {
    const status = c.res.status === 204 || c.res.status === 304 ? 200 : c.res.status;
    c.res = new Response("", { status, headers: c.res.headers });
  }
});

app.use(
  "*",
  cors({
    origin: (origin) => {
      const allowed = cfg("ALLOWED_ORIGINS", "http://localhost:5173")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      return allowed.includes("*") || allowed.includes(origin) ? origin : null;
    },
    allowMethods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type"],
    maxAge: 600,
  }),
);

app.get("/", (c) => c.json({ name: "Locci Drive API", health: "/health" }));
app.get("/health", (c) => c.json({ ok: true }));

// GET /generate-presigned-url?filename=&contentType=
app.get("/generate-presigned-url", async (c) => {
  const filename = c.req.query("filename") ?? "";
  const contentType = c.req.query("contentType") || "application/octet-stream";
  if (!validKey(filename)) return c.json({ success: false, message: "Invalid filename" }, 400);
  const url = await presign("PUT", filename, UPLOAD_TTL, contentType);
  return c.json({ success: true, message: "Pre-signed URL generated!", data: { url, contentType } });
});

// GET /check-file-upload/:filename — 200 once the trigger has indexed it.
app.get("/check-file-upload/:filename", async (c) => {
  const filename = c.req.param("filename");
  const found = await kv.get(FILE_PREFIX + filename);
  if (!found) return c.json({ success: false, message: `File '${filename}' not found!` }, 404);
  return c.json({ success: true, message: `Filename '${filename}' exists!`, data: { filename } });
});

// GET /get-files — { [bucket]: DriveFile[] }, newest first.
app.get("/get-files", async (c) => {
  // shortcut: one KV read per file, fine for a demo drive; keep a single index key past a few hundred files.
  const keys = (await kv.list()).filter((k) => k.startsWith(FILE_PREFIX));
  const files = (await Promise.all(keys.map((k) => kv.get(k))))
    .filter((v): v is string => !!v)
    .map((v) => JSON.parse(v) as DriveFile)
    .sort((a, b) => b.lastModified.localeCompare(a.lastModified));
  return c.json({ [cfg("S3_BUCKET")]: files });
});

// GET /generate-download-url?object=
app.get("/generate-download-url", async (c) => {
  const object = c.req.query("object") ?? "";
  if (!validKey(object)) return c.json({ success: false, message: "Invalid object" }, 400);
  return c.json({ url: await presign("GET", object, DOWNLOAD_TTL) });
});

// DELETE /files/:filename — the trigger drops it from the index too; doing it
// here as well keeps the list right if the UI refreshes first.
app.delete("/files/:filename", async (c) => {
  const filename = c.req.param("filename");
  if (!validKey(filename)) return c.json({ success: false, message: "Invalid filename" }, 400);
  const { client, url } = s3();
  const res = await client.fetch(url(filename), { method: "DELETE" });
  if (!res.ok && res.status !== 404) {
    return c.json({ success: false, message: `Storage answered ${res.status}` }, 502);
  }
  await forget(FILE_PREFIX + filename);
  return c.json({ success: true, data: { filename } });
});

// POST /events/storage — Locci Storage trigger deliveries.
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
  return c.json({ error: err.message }, 500);
});

serve(app);
