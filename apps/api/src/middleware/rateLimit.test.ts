import { describe, it, expect, vi } from "vitest";
import { Hono } from "hono";
import { rateLimit } from "./rateLimit";
import { Env, Variables } from "../types";

describe("Rate Limiting Middleware", () => {
  it("should allow requests under the limit and block the next request", async () => {
    const app = new Hono<{ Bindings: Env; Variables: Variables }>();
    
    // Add user ID to context simulating auth middleware
    app.use("*", async (c, next) => {
      c.set("userId", "user-123");
      await next();
    });
    
    // Rate limit: 2 requests per 60 seconds
    app.use("*", rateLimit(2, 60));
    app.get("/test", (c) => c.text("ok"));

    // In-memory KV store mock
    const store: Record<string, string> = {};
    const mockKv = {
      get: async (key: string) => store[key] || null,
      put: async (key: string, val: string, options?: { expirationTtl?: number }) => {
        store[key] = val;
      },
    };

    // First request - should pass
    const res1 = await app.request("/test", {}, { KV: mockKv } as any);
    expect(res1.status).toBe(200);
    expect(await res1.text()).toBe("ok");

    // Second request - should pass
    const res2 = await app.request("/test", {}, { KV: mockKv } as any);
    expect(res2.status).toBe(200);

    // Third request - should exceed limit and fail with 429
    const res3 = await app.request("/test", {}, { KV: mockKv } as any);
    expect(res3.status).toBe(429);
    
    const body = await res3.json() as any;
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("RATE_LIMITED");
    
    const retryAfter = res3.headers.get("Retry-After");
    expect(retryAfter).not.toBeNull();
    expect(Number(retryAfter)).toBeGreaterThan(0);
  });

  it("should reset the limit after the time window shifts", async () => {
    const app = new Hono<{ Bindings: Env; Variables: Variables }>();
    
    app.use("*", async (c, next) => {
      c.set("userId", "user-123");
      await next();
    });
    
    app.use("*", rateLimit(1, 10)); // 1 request per 10 seconds
    app.get("/test", (c) => c.text("ok"));

    const store: Record<string, string> = {};
    const mockKv = {
      get: async (key: string) => store[key] || null,
      put: async (key: string, val: string, options?: { expirationTtl?: number }) => {
        store[key] = val;
      },
    };

    // Use fake timers to advance time
    vi.useFakeTimers();
    const startTime = 1716200000000; // Fixed timestamp
    vi.setSystemTime(startTime);

    // First request - should pass
    const res1 = await app.request("/test", {}, { KV: mockKv } as any);
    expect(res1.status).toBe(200);

    // Second request within same window - should be blocked
    const res2 = await app.request("/test", {}, { KV: mockKv } as any);
    expect(res2.status).toBe(429);

    // Fast-forward time by 11 seconds (moving to next 10-second bucket)
    vi.setSystemTime(startTime + 11000);

    // Third request - should pass in new window
    const res3 = await app.request("/test", {}, { KV: mockKv } as any);
    expect(res3.status).toBe(200);
    expect(await res3.text()).toBe("ok");

    vi.useRealTimers();
  });

  it("should bypass rate limiting if userId is not in context", async () => {
    const app = new Hono<{ Bindings: Env; Variables: Variables }>();
    // Note: No userId is set on Hono context
    app.use("*", rateLimit(1, 60));
    app.get("/test", (c) => c.text("ok"));

    const store: Record<string, string> = {};
    const mockKv = {
      get: async (key: string) => store[key] || null,
      put: async (key: string, val: string) => { store[key] = val; },
    };

    const res1 = await app.request("/test", {}, { KV: mockKv } as any);
    expect(res1.status).toBe(200);

    const res2 = await app.request("/test", {}, { KV: mockKv } as any);
    expect(res2.status).toBe(200); // Should still pass because userId is missing
  });
});
