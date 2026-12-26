import { test } from "node:test";
import assert from "node:assert/strict";
import type { BucketEvent } from "@locci/storage/events";
import { indexChange, objectUrl, validKey } from "./drive.ts";

const event = (type: BucketEvent["type"], object?: BucketEvent["object"]): BucketEvent => ({
  id: "evt_1",
  type,
  time: "2026-12-27T10:00:00.000Z",
  project: { id: "proj_1" },
  bucket: { id: "bkt_1", name: "locci-drive" },
  object,
  trigger: { id: "trg_1" },
  attempt: 1,
});

test("validKey takes plain names and folders, refuses traversal and junk", () => {
  for (const k of ["photo.jpg", "My Report (final).pdf", "docs/2026/notes.txt"]) {
    assert.equal(validKey(k), true, k);
  }
  for (const k of ["", "/abs.txt", "a/../b", "./a", "a//b", "a/", "x\ny", "a".repeat(513)]) {
    assert.equal(validKey(k), false, JSON.stringify(k));
  }
});

test("objectUrl encodes each segment but keeps the slashes", () => {
  assert.equal(
    objectUrl("https://s3.locci.cloud/", "drive-1", "my docs/a b#1.txt"),
    "https://s3.locci.cloud/drive-1/my%20docs/a%20b%231.txt",
  );
});

test("a created event indexes the file, a deleted one drops it, a ping does nothing", () => {
  assert.deepEqual(
    indexChange(event("object.created", { key: "a.txt", size: 3, contentType: "text/plain" })),
    {
      op: "set",
      key: "file:a.txt",
      file: { name: "a.txt", size: 3, lastModified: "2026-12-27T10:00:00.000Z", contentType: "text/plain" },
    },
  );
  assert.deepEqual(indexChange(event("object.deleted", { key: "a.txt" })), {
    op: "delete",
    key: "file:a.txt",
  });
  assert.equal(indexChange(event("test.ping")), null);
});
