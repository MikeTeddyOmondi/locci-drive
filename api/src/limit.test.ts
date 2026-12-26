import assert from "node:assert/strict";
import { test } from "node:test";
import { current, MAX_FAILURES, recordFailure, retryAfter, WINDOW_MS } from "./limit.ts";

test("locks after MAX_FAILURES inside the window and unlocks when it ends", () => {
  const t0 = 1_000_000;
  let f = null;
  for (let i = 0; i < MAX_FAILURES - 1; i++) f = recordFailure(f, t0 + i);
  assert.equal(retryAfter(f, t0 + 10), 0);
  f = recordFailure(f, t0 + 10);
  assert.equal(retryAfter(f, t0 + 10), Math.ceil((WINDOW_MS - 10) / 1000));
  const raw = JSON.stringify(f);
  assert.ok(current(raw, t0 + WINDOW_MS - 1));
  assert.equal(current(raw, t0 + WINDOW_MS), null);
});

test("unreadable records count as no failures", () => {
  assert.equal(current("not json", 0), null);
  assert.equal(current('{"count":"x"}', 0), null);
  assert.equal(current(null, 0), null);
});
