// Pure helpers, kept apart from app.ts so they can be tested in Node.

import type { BucketEvent } from "@locci/storage/events";

/** One entry of the drive's file list, as the web UI reads it. */
export interface DriveFile {
  name: string;
  size: number;
  lastModified: string;
  contentType?: string;
}

/** KV prefix for one user's file index entries. */
export const filePrefix = (userId: string) => `file:${userId}:`;

/** Each user's objects live under their own folder in the bucket. */
export const userObjectKey = (userId: string, name: string) => `u/${userId}/${name}`;

/** The owner and drive name of a bucket object, or null outside the user folders. */
export function ownerOf(objectKey: string): { userId: string; name: string } | null {
  const m = /^u\/([0-9a-f-]{36})\/(.+)$/.exec(objectKey);
  return m && validKey(m[2]) ? { userId: m[1], name: m[2] } : null;
}

/** An object key the drive accepts from the browser. */
export function validKey(key: string): boolean {
  return (
    key.length > 0 &&
    key.length <= 512 &&
    !key.startsWith("/") &&
    !key.split("/").some((part) => part === "" || part === "." || part === "..") &&
    // No control characters: they break headers and the UI.
    !/[\u0000-\u001f\u007f]/.test(key)
  );
}

/** Path-style object URL, each segment encoded so SigV4 signs what is sent. */
export function objectUrl(endpoint: string, bucket: string, key: string): string {
  const path = key.split("/").map(encodeURIComponent).join("/");
  return `${endpoint.replace(/\/+$/, "")}/${bucket}/${path}`;
}

/**
 * What a trigger delivery does to the KV index: set a file, drop one, or
 * nothing (a test ping, or an event without an object).
 */
export function indexChange(
  event: BucketEvent,
): { op: "set"; key: string; file: DriveFile } | { op: "delete"; key: string } | null {
  const owner = event.object?.key ? ownerOf(event.object.key) : null;
  if (!owner) return null;
  const key = filePrefix(owner.userId) + owner.name;
  if (event.type === "object.deleted") return { op: "delete", key };
  if (event.type !== "object.created") return null;
  return {
    op: "set",
    key,
    file: {
      name: owner.name,
      size: event.object?.size ?? 0,
      lastModified: event.time,
      contentType: event.object?.contentType,
    },
  };
}

const XML_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** Keys and the continuation token from an S3 ListObjectsV2 response. */
export function parseListObjects(xml: string): { keys: string[]; next: string | null } {
  const unescape = (s: string) => s.replace(/&(amp|lt|gt|quot|apos);/g, (_, e: string) => XML_ENTITIES[e]);
  const keys = [...xml.matchAll(/<Key>([^<]*)<\/Key>/g)].map((m) => unescape(m[1]));
  const next = /<IsTruncated>true<\/IsTruncated>/.test(xml)
    ? (xml.match(/<NextContinuationToken>([^<]*)<\/NextContinuationToken>/)?.[1] ?? null)
    : null;
  return { keys, next: next && unescape(next) };
}
