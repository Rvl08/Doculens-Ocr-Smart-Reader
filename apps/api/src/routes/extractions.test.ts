import { describe, it, expect, beforeEach } from "vitest";
import { env } from "cloudflare:test";
import app from "../index";
import { Env, Variables } from "../types";
import { hashPassword } from "../lib/crypto";

async function clearDatabase(db: D1Database) {
  await db.batch([
    db.prepare("DELETE FROM audit_logs"),
    db.prepare("DELETE FROM line_items"),
    db.prepare("DELETE FROM extractions"),
    db.prepare("DELETE FROM documents"),
    db.prepare("DELETE FROM users"),
  ]);
}

describe("Extraction Routes Integration", () => {
  const db = env.DB;
  const kv = env.KV;
  const jwtSecret = "extraction-routes-jwt-secret-key-123456789";

  const testUser = {
    id: "ext-test-user-123",
    email: "ext-test@doculens.com",
    name: "Extraction Tester",
    password_hash: "mockhash",
    plan: "free" as const,
  };

  beforeEach(async () => {
    await clearDatabase(db);
    const keys = await kv.list();
    for (const key of keys.keys) {
      await kv.delete(key.name);
    }

    // Pre-insert test user
    await db
      .prepare("INSERT INTO users (id, email, name, password_hash, plan) VALUES (?, ?, ?, ?, ?)")
      .bind(testUser.id, testUser.email, testUser.name, testUser.password_hash, testUser.plan)
      .run();

    // Mock KV session
    await kv.put(`session:${testUser.id}`, JSON.stringify({ active: true }));
  });

  describe("GET /api/documents/:id/extraction", () => {
    it("should return 401 if unauthorized", async () => {
      const docId = "d0c11111-1111-4111-a111-111111111111";
      const res = await app.request(
        `/api/documents/${docId}/extraction`,
        {
          method: "GET",
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(401);
    });

    it("should return 404 if document does not exist", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const nonExistentDocId = "d0c00000-0000-4000-a000-000000000000";
      const res = await app.request(
        `/api/documents/${nonExistentDocId}/extraction`,
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(404);
    });

    it("should return extraction details and empty line items array if successful", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const docId = "d0c11111-1111-4111-a111-111111111111";
      const extId = "ext11111-1111-4111-a111-111111111111";

      // Insert document
      await db
        .prepare(
          "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(docId, testUser.id, "invoice.pdf", "application/pdf", 1024, "key1", "pending_review")
        .run();

      // Insert extraction
      await db
        .prepare(
          "INSERT INTO extractions (id, document_id, vendor_name, total_amount, currency) VALUES (?, ?, ?, ?, ?)"
        )
        .bind(extId, docId, "Acme Corp", 150.50, "USD")
        .run();

      const res = await app.request(
        `/api/documents/${docId}/extraction`,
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
      expect(body.id).toBe(extId);
      expect(body.vendor_name).toBe("Acme Corp");
      expect(body.total_amount).toBe(150.50);
      expect(body.currency).toBe("USD");
      expect(body.line_items).toBeTypeOf("object");
      expect(body.line_items.length).toBe(0);
    });

    it("should return extraction details with populated line items if present", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const docId = "d0c11111-1111-4111-a111-111111111111";
      const extId = "ext11111-1111-4111-a111-111111111111";

      await db
        .prepare(
          "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(docId, testUser.id, "invoice.pdf", "application/pdf", 1024, "key1", "pending_review")
        .run();

      await db
        .prepare(
          "INSERT INTO extractions (id, document_id, vendor_name, total_amount, currency) VALUES (?, ?, ?, ?, ?)"
        )
        .bind(extId, docId, "Acme Corp", 150.50, "USD")
        .run();

      // Insert line items
      await db
        .prepare(
          "INSERT INTO line_items (id, extraction_id, name, quantity, unit_price, total, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .bind("li-1", extId, "Software Development", 10, 15.05, 150.50, 1)
        .run();

      const res = await app.request(
        `/api/documents/${docId}/extraction`,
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
      expect(body.id).toBe(extId);
      expect(body.line_items.length).toBe(1);
      expect(body.line_items[0].name).toBe("Software Development");
      expect(body.line_items[0].quantity).toBe(10);
      expect(body.line_items[0].total).toBe(150.50);
    });
  });

  describe("PUT /api/documents/:id/extraction", () => {
    it("should update extraction fields and line items successfully", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const docId = "d0c11111-1111-4111-a111-111111111111";
      const extId = "ext11111-1111-4111-a111-111111111111";

      await db
        .prepare(
          "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(docId, testUser.id, "invoice.pdf", "application/pdf", 1024, "key1", "pending_review")
        .run();

      await db
        .prepare(
          "INSERT INTO extractions (id, document_id, vendor_name, total_amount, currency) VALUES (?, ?, ?, ?, ?)"
        )
        .bind(extId, docId, "Acme Corp", 150.50, "USD")
        .run();

      await db
        .prepare(
          "INSERT INTO line_items (id, extraction_id, name, quantity, unit_price, total, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .bind("li-old", extId, "Old Item", 1, 100, 100, 1)
        .run();

      const updatePayload = {
        vendor_name: "Acme Corporation Ltd",
        total_amount: 120.00,
        currency: "EUR",
        document_date: "2026-05-20",
        line_items: [
          {
            name: "Updated Item A",
            quantity: 2,
            unit_price: 60.00,
            total: 120.00,
          },
        ],
      };

      const res = await app.request(
        `/api/documents/${docId}/extraction`,
        {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(updatePayload),
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(200);
      const body = await res.json() as any;
      expect(body.vendor_name).toBe("Acme Corporation Ltd");
      expect(body.total_amount).toBe(120.00);
      expect(body.currency).toBe("EUR");
      expect(body.document_date).toBe("2026-05-20");
      expect(body.is_manually_reviewed).toBe(1);
      expect(body.reviewed_by).toBe(testUser.id);
      expect(body.reviewed_at).not.toBeNull();

      // Verify line items replaced in D1
      const countResult = await db.prepare("SELECT COUNT(*) as count FROM line_items WHERE extraction_id = ?").bind(extId).first<{ count: number }>();
      expect(countResult?.count).toBe(1);

      const li = await db.prepare("SELECT * FROM line_items WHERE extraction_id = ?").bind(extId).first<any>();
      expect(li.name).toBe("Updated Item A");

      // Verify audit log created
      const audit = await db.prepare("SELECT * FROM audit_logs WHERE document_id = ? AND action = ?").bind(docId, "reviewed").first<any>();
      expect(audit).not.toBeNull();
    });

    it("should return 422 if payload fails validation", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const docId = "d0c11111-1111-4111-a111-111111111111";

      const res = await app.request(
        `/api/documents/${docId}/extraction`,
        {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            currency: "INVALID", // Not 3 chars
            document_date: "20-05-2026", // Wrong format
          }),
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(422);
    });
  });

  describe("POST /api/documents/:id/approve", () => {
    it("should approve the document and transition status successfully", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const docId = "d0c11111-1111-4111-a111-111111111111";
      const extId = "ext11111-1111-4111-a111-111111111111";

      await db
        .prepare(
          "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(docId, testUser.id, "invoice.pdf", "application/pdf", 1024, "key1", "pending_review")
        .run();

      await db
        .prepare(
          "INSERT INTO extractions (id, document_id, vendor_name, total_amount, currency, is_manually_reviewed) VALUES (?, ?, ?, ?, ?, ?)"
        )
        .bind(extId, docId, "Acme Corp", 150.50, "USD", 0)
        .run();

      const res = await app.request(
        `/api/documents/${docId}/approve`,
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
      expect(body.status).toBe("approved");

      // Verify status in D1
      const doc = await db.prepare("SELECT * FROM documents WHERE id = ?").bind(docId).first<any>();
      expect(doc.status).toBe("approved");

      // Verify manually reviewed set to 1
      const ext = await db.prepare("SELECT * FROM extractions WHERE document_id = ?").bind(docId).first<any>();
      expect(ext.is_manually_reviewed).toBe(1);

      // Verify audit log created
      const audit = await db.prepare("SELECT * FROM audit_logs WHERE document_id = ? AND action = ?").bind(docId, "approved").first<any>();
      expect(audit).not.toBeNull();
    });
  });
});
