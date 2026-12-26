// Pure helpers, kept apart from app.ts so they can be tested in Node.

import type { BucketEvent } from "@locci/storage/events";

/** One entry of the drive's file list, as the web UI reads it. */
export interface DriveFile {
  name: string;
  size: number;
  lastModified: string;
  contentType?: string;
}

/** KV keys for the file index all start with this. */
export const FILE_PREFIX = "file:";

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
  const objectKey = event.object?.key;
  if (!objectKey) return null;
  const key = FILE_PREFIX + objectKey;
  if (event.type === "object.deleted") return { op: "delete", key };
  if (event.type !== "object.created") return null;
  return {
    op: "set",
    key,
    file: {
      name: objectKey,
      size: event.object?.size ?? 0,
      lastModified: event.time,
      contentType: event.object?.contentType,
    },
  };
}
