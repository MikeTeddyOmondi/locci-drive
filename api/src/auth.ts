// Email and password accounts kept in KV, sessions as a JWT in an HttpOnly cookie.

import { kv } from "@locci/functions";
import type { Context, MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { sign, verify } from "hono/jwt";

export type AuthEnv = { Variables: { userId: string; email: string } };

interface User {
  id: string;
  email: string;
  salt: string;
  hash: string;
  iterations: number;
  createdAt: string;
}

const COOKIE = "drive_session";
const SESSION_SECONDS = 7 * 24 * 3600;
// OWASP's figure for PBKDF2-SHA256. Stored per user, so it can be raised later.
const ITERATIONS = 600_000;

const userKey = (email: string) => `user:${email}`;
const hex = (b: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const unhex = (s: string) => new Uint8Array(s.match(/../g)!.map((h) => parseInt(h, 16)));

export function normalizeEmail(email: unknown): string | null {
  if (typeof email !== "string") return null;
  const e = email.trim().toLowerCase();
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256));
}

/** Compare without stopping at the first difference. */
function sameHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createUser(email: string, password: string): Promise<User | null> {
  if (await kv.get(userKey(email))) return null;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const user: User = {
    id: crypto.randomUUID(),
    email,
    salt: hex(salt),
    hash: await derive(password, salt, ITERATIONS),
    iterations: ITERATIONS,
    createdAt: new Date().toISOString(),
  };
  // shortcut: get-then-set can race two signups for one email; fine for a demo, use a KV with set-if-absent otherwise.
  await kv.set(userKey(email), JSON.stringify(user));
  return user;
}

export async function checkPassword(email: string, password: string): Promise<User | null> {
  const raw = await kv.get(userKey(email));
  if (!raw) {
    // Same work as a real check, so a missing account takes as long as a wrong password.
    await derive(password, new Uint8Array(16), ITERATIONS);
    return null;
  }
  const user = JSON.parse(raw) as User;
  return sameHex(await derive(password, unhex(user.salt), user.iterations), user.hash) ? user : null;
}

export async function deleteUser(email: string) {
  await kv.delete(userKey(email));
}

export async function startSession(c: Context, user: User, secret: string) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const token = await sign({ sub: user.id, email: user.email, exp }, secret, "HS256");
  setCookie(c, COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export function endSession(c: Context) {
  deleteCookie(c, COOKIE, { path: "/", secure: true });
}

/** 401 unless the request carries a valid session; sets userId and email. */
export function requireUser(secret: () => string): MiddlewareHandler<AuthEnv> {
  return async (c, next) => {
    const token = getCookie(c, COOKIE);
    if (!token) return c.json({ error: "sign in first" }, 401);
    let claims;
    try {
      claims = await verify(token, secret(), "HS256");
    } catch {
      return c.json({ error: "session expired, sign in again" }, 401);
    }
    // A token outlives its account, so check the account is still there (and is the same one).
    const raw = await kv.get(userKey(String(claims.email)));
    if (!raw || (JSON.parse(raw) as User).id !== claims.sub) {
      endSession(c);
      return c.json({ error: "account no longer exists" }, 401);
    }
    c.set("userId", String(claims.sub));
    c.set("email", String(claims.email));
    await next();
  };
}
