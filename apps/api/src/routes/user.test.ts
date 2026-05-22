import { describe, it, expect, beforeEach } from "vitest";
import { env } from "cloudflare:test";
import { Hono } from "hono";
import { userRouter } from "./user";
import { Env, Variables } from "../types";
import { hashPassword } from "../lib/crypto";

async function clearDatabase(db: D1Database) {
  await db.batch([
    db.prepare("DELETE FROM usage_tracking"),
    db.prepare("DELETE FROM users"),
  ]);
}

describe("User Routes Integration", () => {
  const db = env.DB;
  const kv = env.KV;
  const jwtSecret = "user-routes-jwt-secret-key-123456789";

  const app = new Hono<{ Bindings: Env; Variables: Variables }>();
  app.route("/api/user", userRouter);

  const testUser = {
    id: "test-user-id-999",
    email: "user-profile@doculens.com",
    name: "Original Name",
    password_hash: "mockhash",
    plan: "free" as const,
  };

  beforeEach(async () => {
    await clearDatabase(db);
    const keys = await kv.list();
    for (const key of keys.keys) {
      await kv.delete(key.name);
    }

    // Pre-insert a free plan user
    await db
      .prepare("INSERT INTO users (id, email, name, password_hash, plan) VALUES (?, ?, ?, ?, ?)")
      .bind(testUser.id, testUser.email, testUser.name, testUser.password_hash, testUser.plan)
      .run();

    // Mock KV session
    await kv.put(`session:${testUser.id}`, JSON.stringify({ active: true }));
  });

  describe("GET /api/user/profile", () => {
    it("should return the user profile without password_hash", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const res = await app.request(
        "/api/user/profile",
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(200);
      const body = await res.json() as any;
      expect(body.id).toBe(testUser.id);
      expect(body.email).toBe(testUser.email);
      expect(body.name).toBe(testUser.name);
      expect(body.plan).toBe(testUser.plan);
      expect(body.password_hash).toBeUndefined();
    });
  });

  describe("PUT /api/user/profile", () => {
    it("should update user name and return the updated profile", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const payload = {
        name: "New Updated Name",
      };

      const res = await app.request(
        "/api/user/profile",
        {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(200);
      const body = await res.json() as any;
      expect(body.name).toBe(payload.name);
      expect(body.password_hash).toBeUndefined();

      // Check D1 update
      const dbUser = await db.prepare("SELECT * FROM users WHERE id = ?").bind(testUser.id).first<any>();
      expect(dbUser.name).toBe(payload.name);
    });
  });

  describe("GET /api/user/usage", () => {
    it("should return the usage limit and current progress for free plan user", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      // Pre-insert usage tracking
      const period = new Date().toISOString().substring(0, 7);
      await db
        .prepare("INSERT INTO usage_tracking (id, user_id, period, documents_processed) VALUES (?, ?, ?, ?)")
        .bind("usage-id-1", testUser.id, period, 4)
        .run();

      const res = await app.request(
        "/api/user/usage",
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(200);
      const body = await res.json() as any;
      expect(body.documents_used).toBe(4);
      expect(body.documents_limit).toBe(10);
      expect(body.period).toBe(period);
      expect(body.plan).toBe("free");
    });

    it("should return correct limits for business plan user", async () => {
      // Create a business user
      const bizUserId = "biz-user-123";
      await db
        .prepare("INSERT INTO users (id, email, name, password_hash, plan) VALUES (?, ?, ?, ?, ?)")
        .bind(bizUserId, "biz@doculens.com", "Biz", "hash", "business")
        .run();
      await kv.put(`session:${bizUserId}`, JSON.stringify({ active: true }));

      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: bizUserId, email: "biz@doculens.com", plan: "business", exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const res = await app.request(
        "/api/user/usage",
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(200);
      const body = await res.json() as any;
      expect(body.documents_used).toBe(0); // No record in D1 yet
      expect(body.documents_limit).toBeNull(); // Business plan is unlimited (null)
      expect(body.plan).toBe("business");
    });
  });
});
