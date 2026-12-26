// Failed-login throttle: a fixed window per email, counted in one KV record.

export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60 * 1000;

export interface Failures {
  count: number;
  since: number; // ms epoch of the first failure in the window
}

/** Parse a stored record; anything unreadable or from an old window counts as none. */
export function current(raw: string | null, now: number): Failures | null {
  if (!raw) return null;
  try {
    const f = JSON.parse(raw) as Failures;
    return typeof f.count === "number" && typeof f.since === "number" && now - f.since < WINDOW_MS ? f : null;
  } catch {
    return null;
  }
}

/** Seconds until the window ends when the email is locked, else 0. */
export function retryAfter(f: Failures | null, now: number): number {
  return f && f.count >= MAX_FAILURES ? Math.ceil((f.since + WINDOW_MS - now) / 1000) : 0;
}

export function recordFailure(f: Failures | null, now: number): Failures {
  return f ? { count: f.count + 1, since: f.since } : { count: 1, since: now };
}
