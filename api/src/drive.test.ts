import { test } from "node:test";
import assert from "node:assert/strict";
import type { BucketEvent } from "@locci/storage/events";
import { indexChange, objectUrl, ownerOf, parseListObjects, userObjectKey, validKey } from "./drive.ts";

const U = "6f1c2a52-9d3e-4b7a-8f10-2c3d4e5f6a7b";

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

test("ownerOf reads the user folder back, and refuses anything else", () => {
  assert.deepEqual(ownerOf(userObjectKey(U, "docs/a.txt")), { userId: U, name: "docs/a.txt" });
  for (const k of ["a.txt", `u/${U}/`, `u/not-a-uuid/a.txt`, `u/${U}/../x`]) {
    assert.equal(ownerOf(k), null, k);
  }
});

test("a created event indexes the file under its owner, a deleted one drops it, others do nothing", () => {
  assert.deepEqual(
    indexChange(event("object.created", { key: `u/${U}/a.txt`, size: 3, contentType: "text/plain" })),
    {
      op: "set",
      key: `file:${U}:a.txt`,
      file: { name: "a.txt", size: 3, lastModified: "2026-12-27T10:00:00.000Z", contentType: "text/plain" },
    },
  );
  assert.deepEqual(indexChange(event("object.deleted", { key: `u/${U}/a.txt` })), {
    op: "delete",
    key: `file:${U}:a.txt`,
  });
  assert.equal(indexChange(event("test.ping")), null);
  assert.equal(indexChange(event("object.created", { key: "outside.txt", size: 1 })), null);
});

test("parseListObjects reads keys, unescapes them, and follows truncation", () => {
  const page = (truncated: boolean) =>
    `<ListBucketResult><IsTruncated>${truncated}</IsTruncated><Contents><Key>u/1/a &amp; b.txt</Key></Contents>` +
    `<Contents><Key>u/1/c.txt</Key></Contents><NextContinuationToken>tok&amp;1</NextContinuationToken></ListBucketResult>`;
  assert.deepEqual(parseListObjects(page(true)), { keys: ["u/1/a & b.txt", "u/1/c.txt"], next: "tok&1" });
  assert.equal(parseListObjects(page(false)).next, null);
  assert.deepEqual(parseListObjects("<ListBucketResult><IsTruncated>false</IsTruncated></ListBucketResult>").keys, []);
});
