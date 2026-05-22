import { MiddlewareHandler } from "hono";
import { Env, Variables } from "../types";

/**
 * KV-backed window-based rate limiting middleware.
 * Throttles requests per user based on a configured request limit and time window.
 *
 * @param maxRequests Maximum number of requests allowed in the window.
 * @param windowSeconds Duration of the rate limit window in seconds.
 */
export const rateLimit = (
  maxRequests: number,
  windowSeconds: number
): MiddlewareHandler<{ Bindings: Env; Variables: Variables }> => {
  return async (c, next) => {
    const userId = c.get("userId");

    // Bypass rate limiting if userId is not populated in the context
    if (!userId) {
      await next();
      return;
    }

    const now = Date.now();
    const windowMs = windowSeconds * 1000;
    const windowBucket = Math.floor(now / windowMs);
    const key = `ratelimit:${userId}:${windowBucket}`;

    let currentCount = 0;
    try {
      const val = await c.env.KV.get(key);
      if (val) {
        currentCount = parseInt(val, 10);
      }
    } catch (err) {
      // Fail-open or log error. For MVP we assume 0 to avoid breaking user experience on KV read failures.
      currentCount = 0;
    }

    if (currentCount >= maxRequests) {
      const nextWindowStart = (windowBucket + 1) * windowMs;
      const retryAfter = Math.max(1, Math.ceil((nextWindowStart - now) / 1000));

      c.header("Retry-After", String(retryAfter));
      return c.json(
        {
          success: false,
          error: {
            code: "RATE_LIMITED",
            message: `Too many requests. Please retry after ${retryAfter} seconds.`,
          },
        },
        429
      );
    }

    const nextCount = currentCount + 1;
    try {
      await c.env.KV.put(key, String(nextCount), { expirationTtl: windowSeconds });
    } catch (err) {
      // Silently catch KV write failures to not disrupt request processing
    }

    await next();
  };
};
