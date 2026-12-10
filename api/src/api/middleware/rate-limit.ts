import type { RequestHandler } from "express";

import { AppError } from "../../platform/errors";

type Bucket = {
  count: number;
  resetAt: number;
};

const MAX_BUCKETS = 5_000;

const buckets = new Map<string, Bucket>();

const sweepExpired = (now: number) => {
  if (buckets.size <= MAX_BUCKETS) {
    return;
  }

  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
};

export const rateLimit = (options: {
  windowMs: number;
  max: number;
  keyPrefix: string;
}): RequestHandler => {
  return (req, res, next) => {
    const now = Date.now();
    const identity = req.user?.id ?? req.ip ?? "anonymous";
    const key = `${options.keyPrefix}:${identity}`;
    let bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + options.windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    sweepExpired(now);

    const remaining = Math.max(options.max - bucket.count, 0);
    res.setHeader("RateLimit-Limit", String(options.max));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(Math.ceil(bucket.resetAt / 1000)));

    if (bucket.count > options.max) {
      const retryAfterSeconds = Math.max(Math.ceil((bucket.resetAt - now) / 1000), 1);
      res.setHeader("Retry-After", String(retryAfterSeconds));
      throw new AppError(429, "RATE_LIMITED", "Too many booking requests. Try again shortly.");
    }

    next();
  };
};
