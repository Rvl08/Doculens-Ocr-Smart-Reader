import { describe, it, expect, beforeEach } from "vitest";
import { env } from "cloudflare:test";
import { Hono } from "hono";
import { authRouter } from "./auth";
import { Env, Variables } from "../types";
import { hashPassword } from "../lib/crypto";

async function clearDatabase(db: D1Database) {
  await db.batch([
    db.prepare("DELETE FROM line_items"),
    db.prepare("DELETE FROM extractions"),
    db.prepare("DELETE FROM documents"),
    db.prepare("DELETE FROM usage_tracking"),
    db.prepare("DELETE FROM audit_logs"),
    db.prepare("DELETE FROM subscriptions"),
    db.prepare("DELETE FROM sessions"),
    db.prepare("DELETE FROM users"),
  ]);
}

describe("Authentication Routes Integration", () => {
  const db = env.DB;
  const kv = env.KV;
  const jwtSecret = "integration-testing-jwt-secret-key-12345";

  // Create clean Hono app with authRouter mounted
  const app = new Hono<{ Bindings: Env; Variables: Variables }>();
  app.route("/api/auth", authRouter);

  beforeEach(async () => {
    await clearDatabase(db);
    // Clear all KV keys
    const keys = await kv.list();
    for (const key of keys.keys) {
      await kv.delete(key.name);
    }
  });

  describe("POST /api/auth/register", () => {
    it("should register a new user successfully and hash their password", async () => {
      const payload = {
        email: "newuser@doculens.com",
        password: "securepassword123",
        name: "New User",
      };

      const res = await app.request(
        "/api/auth/register",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(201);
      const body = await res.json() as any;
      expect(body.id).toBeTypeOf("string");
      expect(body.email).toBe(payload.email);
      expect(body.name).toBe(payload.name);
      expect(body.password_hash).toBeUndefined(); // Crucial security check

      // Verify D1 has the record
      const dbUser = await db.prepare("SELECT * FROM users WHERE email = ?").bind(payload.email).first<any>();
      expect(dbUser).not.toBeNull();
      expect(dbUser.email).toBe(payload.email);
      expect(dbUser.name).toBe(payload.name);
      expect(dbUser.password_hash).not.toBe(payload.password); // Should be hashed
    });

    it("should return 409 EMAIL_EXISTS if the email is already registered", async () => {
      // Pre-insert user
      const hashed = await hashPassword("somepwd123");
      await db
        .prepare("INSERT INTO users (id, email, name, password_hash, plan) VALUES (?, ?, ?, ?, ?)")
        .bind("existing-user-id", "duplicate@doculens.com", "Existing", hashed, "free")
        .run();

      const payload = {
        email: "duplicate@doculens.com",
        password: "securepassword123",
        name: "New Name",
      };

      const res = await app.request(
        "/api/auth/register",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(409);
      const body = await res.json() as any;
      expect(body.success).toBe(false);
      expect(body.error.code).toBe("EMAIL_EXISTS");
    });

    it("should return 422 for invalid payloads (validation error)", async () => {
      const payload = {
        email: "not-an-email",
        password: "short", // min length 8
        name: "",
      };

      const res = await app.request(
        "/api/auth/register",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(422); // Zod validator returns 400 or 422
    });
  });

  describe("POST /api/auth/login", () => {
    beforeEach(async () => {
      // Pre-insert a valid user for login tests
      const hashed = await hashPassword("mysecretpassword");
      await db
        .prepare("INSERT INTO users (id, email, name, password_hash, plan) VALUES (?, ?, ?, ?, ?)")
        .bind("user-login-123", "user@doculens.com", "Login User", hashed, "pro")
        .run();
    });

    it("should log in successfully with valid credentials and return JWT & KV session", async () => {
      const payload = {
        email: "user@doculens.com",
        password: "mysecretpassword",
      };

      const res = await app.request(
        "/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(200);
      const body = await res.json() as any;
      expect(body.token).toBeTypeOf("string");
      expect(body.user.id).toBe("user-login-123");
      expect(body.user.email).toBe(payload.email);
      expect(body.user.name).toBe("Login User");
      expect(body.user.plan).toBe("pro");

      // Verify session exists in KV
      const sessionInKv = await kv.get(`session:${body.user.id}`);
      expect(sessionInKv).not.toBeNull();
      const sessionData = JSON.parse(sessionInKv!);
      expect(sessionData.email).toBe(payload.email);
    });

    it("should return 401 INVALID_CREDENTIALS for wrong password", async () => {
      const payload = {
        email: "user@doculens.com",
        password: "wrongpassword",
      };

      const res = await app.request(
        "/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(401);
      const body = await res.json() as any;
      expect(body.success).toBe(false);
      expect(body.error.code).toBe("INVALID_CREDENTIALS");
    });

    it("should return 401 INVALID_CREDENTIALS for non-existent email", async () => {
      const payload = {
        email: "notfound@doculens.com",
        password: "somepassword",
      };

      const res = await app.request(
        "/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(401);
      const body = await res.json() as any;
      expect(body.success).toBe(false);
      expect(body.error.code).toBe("INVALID_CREDENTIALS");
    });
  });

  describe("POST /api/auth/logout", () => {
    it("should log out successfully and delete session from KV", async () => {
      // Mock an active session in KV
      await kv.put("session:user-logout-123", JSON.stringify({ active: true }));

      // Sign a valid token to authorize the request
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: "user-logout-123", email: "user@doculens.com", plan: "free", exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const res = await app.request(
        "/api/auth/logout",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(200);
      const body = await res.json() as any;
      expect(body.message).toBe("Logged out");

      // Verify KV session was deleted
      const sessionInKv = await kv.get("session:user-logout-123");
      expect(sessionInKv).toBeNull();
    });
  });

  describe("GET /api/auth/me", () => {
    it("should return current user details successfully", async () => {
      // Pre-insert user
      const hashed = await hashPassword("pwd123");
      const testUser = {
        id: "user-me-123",
        email: "me@doculens.com",
        name: "Me User",
        password_hash: hashed,
        plan: "business" as const,
      };
      await db
        .prepare("INSERT INTO users (id, email, name, password_hash, plan) VALUES (?, ?, ?, ?, ?)")
        .bind(testUser.id, testUser.email, testUser.name, testUser.password_hash, testUser.plan)
        .run();

      // Mock an active session in KV
      await kv.put(`session:${testUser.id}`, JSON.stringify({ active: true }));

      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const res = await app.request(
        "/api/auth/me",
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
      expect(body.password_hash).toBeUndefined(); // Security check
      expect(body.created_at).toBeTypeOf("string");
    });
  });
});
