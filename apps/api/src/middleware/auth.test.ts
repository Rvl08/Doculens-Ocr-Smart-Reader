import { describe, it, expect } from "vitest";
import { Hono } from "hono";
import { sign } from "hono/jwt";
import { authMiddleware } from "./auth";
import { Env, Variables } from "../types";

describe("Authentication Middleware", () => {
  const mockJwtSecret = "super-secret-key-for-testing-only-123456";

  it("should return 401 UNAUTHORIZED if Authorization header is missing", async () => {
    const app = new Hono<{ Bindings: Env; Variables: Variables }>();
    app.use("*", authMiddleware());
    app.get("/protected", (c) => c.json({ ok: true }));

    const res = await app.request("/protected", {}, {
      JWT_SECRET: mockJwtSecret,
    } as any);

    expect(res.status).toBe(401);
    const body = await res.json() as any;
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("should return 401 UNAUTHORIZED if Authorization header does not use Bearer scheme", async () => {
    const app = new Hono<{ Bindings: Env; Variables: Variables }>();
    app.use("*", authMiddleware());
    app.get("/protected", (c) => c.json({ ok: true }));

    const res = await app.request(
      "/protected",
      {
        headers: {
          "Authorization": "Basic abcdef",
        },
      },
      {
        JWT_SECRET: mockJwtSecret,
      } as any
    );

    expect(res.status).toBe(401);
    const body = await res.json() as any;
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("should return 401 INVALID_TOKEN if token is malformed", async () => {
    const app = new Hono<{ Bindings: Env; Variables: Variables }>();
    app.use("*", authMiddleware());
    app.get("/protected", (c) => c.json({ ok: true }));

    const res = await app.request(
      "/protected",
      {
        headers: {
          "Authorization": "Bearer not-a-valid-jwt-token",
        },
      },
      {
        JWT_SECRET: mockJwtSecret,
      } as any
    );

    expect(res.status).toBe(401);
    const body = await res.json() as any;
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("INVALID_TOKEN");
  });

  it("should return 401 INVALID_TOKEN if token is expired", async () => {
    const app = new Hono<{ Bindings: Env; Variables: Variables }>();
    app.use("*", authMiddleware());
    app.get("/protected", (c) => c.json({ ok: true }));

    // Token expired in the past
    const expiredPayload = {
      sub: "user-123",
      email: "test@doculens.com",
      plan: "pro",
      exp: Math.floor(Date.now() / 1000) - 60, // 1 minute ago
    };
    const expiredToken = await sign(expiredPayload, mockJwtSecret);

    const res = await app.request(
      "/protected",
      {
        headers: {
          "Authorization": `Bearer ${expiredToken}`,
        },
      },
      {
        JWT_SECRET: mockJwtSecret,
      } as any
    );

    expect(res.status).toBe(401);
    const body = await res.json() as any;
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("INVALID_TOKEN");
  });

  it("should return 401 SESSION_EXPIRED if JWT is valid but KV session is missing", async () => {
    const app = new Hono<{ Bindings: Env; Variables: Variables }>();
    app.use("*", authMiddleware());
    app.get("/protected", (c) => c.json({ ok: true }));

    const payload = {
      sub: "user-123",
      email: "test@doculens.com",
      plan: "pro",
      exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour in the future
    };
    const token = await sign(payload, mockJwtSecret);

    // Mock KV to return null for the session key
    const mockKv = {
      get: async (key: string) => null,
    };

    const res = await app.request(
      "/protected",
      {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      },
      {
        JWT_SECRET: mockJwtSecret,
        KV: mockKv,
      } as any
    );

    expect(res.status).toBe(401);
    const body = await res.json() as any;
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("SESSION_EXPIRED");
  });

  it("should successfully set context variables and proceed if JWT is valid and KV session exists", async () => {
    const app = new Hono<{ Bindings: Env; Variables: Variables }>();
    app.use("*", authMiddleware());
    app.get("/protected", (c) => {
      return c.json({
        ok: true,
        userId: c.get("userId"),
        userPlan: c.get("userPlan"),
      });
    });

    const payload = {
      sub: "user-123",
      email: "test@doculens.com",
      plan: "pro",
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
    const token = await sign(payload, mockJwtSecret);

    // Mock KV to return session data
    const mockKv = {
      get: async (key: string) => {
        if (key === "session:user-123") {
          return JSON.stringify({ active: true });
        }
        return null;
      },
    };

    const res = await app.request(
      "/protected",
      {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      },
      {
        JWT_SECRET: mockJwtSecret,
        KV: mockKv,
      } as any
    );

    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body.ok).toBe(true);
    expect(body.userId).toBe("user-123");
    expect(body.userPlan).toBe("pro");
  });
});
