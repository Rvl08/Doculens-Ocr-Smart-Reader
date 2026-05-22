import { describe, it, expect, beforeEach } from "vitest";
import { env } from "cloudflare:test";
import app from "../index";
import { hashPassword } from "../lib/crypto";

async function clearDatabase(db: D1Database) {
  await db.batch([
    db.prepare("DELETE FROM audit_logs"),
    db.prepare("DELETE FROM usage_tracking"),
    db.prepare("DELETE FROM extractions"),
    db.prepare("DELETE FROM documents"),
    db.prepare("DELETE FROM users"),
  ]);
}

describe("Export Routes Integration", () => {
  const db = env.DB;
  const kv = env.KV;
  const jwtSecret = "export-routes-jwt-secret-1234567890";

  const testUser = {
    id: "export-test-user-123",
    email: "export-test@doculens.com",
    name: "Export Tester",
    password_hash: "mockhash",
    plan: "free" as const,
  };

  const docId1 = "d0c00001-1111-4111-a111-111111111111";
  const docId2 = "d0c00002-2222-4222-a222-222222222222";
  const otherUserId = "someone-else-export";
  const otherDocId = "d0c00003-3333-4333-a333-333333333333";

  beforeEach(async () => {
    await clearDatabase(db);
    const keys = await kv.list();
    for (const key of keys.keys) {
      await kv.delete(key.name);
    }

    // Pre-insert user
    await db
      .prepare("INSERT INTO users (id, email, name, password_hash, plan) VALUES (?, ?, ?, ?, ?)")
      .bind(testUser.id, testUser.email, testUser.name, testUser.password_hash, testUser.plan)
      .run();

    // Pre-insert another user (for foreign key check)
    await db
      .prepare("INSERT INTO users (id, email, name, password_hash, plan) VALUES (?, ?, ?, ?, ?)")
      .bind(otherUserId, "other@doculens.com", "Other User", "hash", "free")
      .run();

    // Mock KV session
    await kv.put(`session:${testUser.id}`, JSON.stringify({ active: true }));

    // Seed approved document for testUser
    await db
      .prepare(
        "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(docId1, testUser.id, "receipt1.png", "image/png", 500, "r2-1", "approved")
      .run();

    // Seed extraction for document 1
    await db
      .prepare(
        "INSERT INTO extractions (id, document_id, vendor_name, total_amount, currency, is_manually_reviewed) VALUES (?, ?, ?, ?, ?, ?)"
      )
      .bind("ext-1", docId1, "Starbucks", 5.5, "USD", 0)
      .run();

    // Seed pending_review document for testUser
    await db
      .prepare(
        "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(docId2, testUser.id, "receipt2.png", "image/png", 600, "r2-2", "pending_review")
      .run();

    // Seed another user's approved document
    await db
      .prepare(
        "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(otherDocId, otherUserId, "other-file.png", "image/png", 100, "r2-3", "approved")
      .run();

    // Seed extraction for other user's document
    await db
      .prepare(
        "INSERT INTO extractions (id, document_id, vendor_name, total_amount, currency) VALUES (?, ?, ?, ?, ?)"
      )
      .bind("ext-other", otherDocId, "Walmart", 100.0, "USD")
      .run();
  });

  it("should return 401 UNAUTHORIZED if not authenticated", async () => {
    const res = await app.request(
      "/api/export/csv",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      },
      { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
    );

    expect(res.status).toBe(401);
  });

  it("should export all approved documents for the user if no filters or IDs are provided", async () => {
    const HonoJwt = await import("hono/jwt");
    const token = await HonoJwt.sign(
      { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
      jwtSecret
    );

    const res = await app.request(
      "/api/export/csv",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      },
      { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    expect(res.headers.get("Content-Disposition")).toContain("attachment; filename=");
    
    const csvContent = await res.text();
    expect(csvContent.startsWith("\uFEFF")).toBe(true);

    // Should contain Starbucks (approved document for testUser)
    expect(csvContent).toContain("Starbucks");
    // Should NOT contain Walmart (belongs to another user)
    expect(csvContent).not.toContain("Walmart");
  });

  it("should export only specified document IDs", async () => {
    const HonoJwt = await import("hono/jwt");
    const token = await HonoJwt.sign(
      { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
      jwtSecret
    );

    const res = await app.request(
      "/api/export/csv",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          document_ids: [docId1],
        }),
      },
      { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
    );

    expect(res.status).toBe(200);
    const csvContent = await res.text();
    expect(csvContent).toContain("Starbucks");
    expect(csvContent).not.toContain("Walmart");
  });

  it("should filter out other users' document IDs and return empty if no valid IDs", async () => {
    const HonoJwt = await import("hono/jwt");
    const token = await HonoJwt.sign(
      { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
      jwtSecret
    );

    const res = await app.request(
      "/api/export/csv",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          document_ids: [otherDocId], // not owned
        }),
      },
      { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
    );

    expect(res.status).toBe(200);
    const csvContent = await res.text();
    expect(csvContent).not.toContain("Walmart");
    expect(csvContent).not.toContain("Starbucks");
  });

  it("should filter by status if filter is provided", async () => {
    const HonoJwt = await import("hono/jwt");
    const token = await HonoJwt.sign(
      { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
      jwtSecret
    );

    // Let's request pending_review documents
    const res = await app.request(
      "/api/export/csv",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          filters: {
            status: "pending_review",
          },
        }),
      },
      { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
    );

    expect(res.status).toBe(200);
    const csvContent = await res.text();
    // doc2 is pending_review, should be in export (but no extraction yet, so it won't have Starbucks)
    expect(csvContent).toContain("pending_review");
    expect(csvContent).not.toContain("Starbucks");
  });
});
