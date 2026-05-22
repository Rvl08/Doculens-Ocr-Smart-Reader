import { describe, it, expect, beforeEach } from "vitest";
import { env } from "cloudflare:test";
import app from "../index";
import { Env, Variables } from "../types";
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

describe("Document Routes Integration", () => {
  const db = env.DB;
  const kv = env.KV;
  const queue = env.OCR_QUEUE;
  const jwtSecret = "doc-routes-jwt-secret-key-123456789";

  const testUser = {
    id: "doc-test-user-123",
    email: "doc-test@doculens.com",
    name: "Doc Tester",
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

  describe("POST /api/documents/presign", () => {
    it("should generate a presigned URL successfully for a valid file", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const payload = {
        filename: "invoice.pdf",
        fileType: "application/pdf",
        fileSize: 1024 * 1024, // 1MB
      };

      const res = await app.request(
        "/api/documents/presign",
        {
          method: "POST",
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
      expect(body.documentId).toBeTypeOf("string");
      expect(body.presignedUrl).toBeTypeOf("string");
      expect(body.r2Key).toContain(testUser.id);
      expect(body.r2Key).toContain(body.documentId);

      // Verify D1 status is pending_upload
      const doc = await db.prepare("SELECT * FROM documents WHERE id = ?").bind(body.documentId).first<any>();
      expect(doc).not.toBeNull();
      expect(doc.status).toBe("pending_upload");
    });

    it("should return 422 for invalid MIME type", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const payload = {
        filename: "malicious.exe",
        fileType: "application/x-msdownload",
        fileSize: 500,
      };

      const res = await app.request(
        "/api/documents/presign",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(422);
    });

    it("should return 429 LIMIT_EXCEEDED when monthly upload limit is reached", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      // Simulate limit reached (10 documents processed for free user)
      const period = new Date().toISOString().substring(0, 7);
      await db
        .prepare("INSERT INTO usage_tracking (id, user_id, period, documents_processed) VALUES (?, ?, ?, ?)")
        .bind("limit-usage-id", testUser.id, period, 10)
        .run();

      const payload = {
        filename: "receipt.png",
        fileType: "image/png",
        fileSize: 200 * 1024,
      };

      const res = await app.request(
        "/api/documents/presign",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(429);
      const body = await res.json() as any;
      expect(body.success).toBe(false);
      expect(body.error.code).toBe("LIMIT_EXCEEDED");
    });
  });

  describe("POST /api/documents/confirm", () => {
    it("should confirm upload, transition status, and publish to queue", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const docId = "d0c11111-1111-4111-a111-111111111111";
      const r2Key = `${testUser.id}/${docId}/original.pdf`;

      // Pre-insert pending upload document
      await db
        .prepare(
          "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(docId, testUser.id, "invoice.pdf", "application/pdf", 1024, r2Key, "pending_upload")
        .run();

      const res = await app.request(
        "/api/documents/confirm",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ documentId: docId }),
        },
        { DB: db, KV: kv, OCR_QUEUE: queue, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(200);
      const body = await res.json() as any;
      expect(body.documentId).toBe(docId);
      expect(body.status).toBe("processing");

      // Verify status updated in D1
      const doc = await db.prepare("SELECT * FROM documents WHERE id = ?").bind(docId).first<any>();
      expect(doc.status).toBe("uploaded");

      // Verify usage counter incremented
      const period = new Date().toISOString().substring(0, 7);
      const usage = await db.prepare("SELECT * FROM usage_tracking WHERE user_id = ? AND period = ?").bind(testUser.id, period).first<any>();
      expect(usage).not.toBeNull();
      expect(usage.documents_processed).toBe(1);

      // Verify audit log created
      const audit = await db.prepare("SELECT * FROM audit_logs WHERE document_id = ?").bind(docId).first<any>();
      expect(audit).not.toBeNull();
      expect(audit.action).toBe("upload");
    });
  });

  describe("GET /api/documents", () => {
    it("should list only documents belonging to requesting user", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      // Pre-insert another user for foreign key constraint
      await db
        .prepare("INSERT INTO users (id, email, name, password_hash, plan) VALUES (?, ?, ?, ?, ?)")
        .bind("someone-else", "someone@doculens.com", "Someone Else", "hash", "free")
        .run();

      // Insert own document
      await db
        .prepare(
          "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .bind("d0c22222-2222-4222-a222-222222222222", testUser.id, "my-file.png", "image/png", 500, "key1", "uploaded")
        .run();

      // Insert another user's document
      await db
        .prepare(
          "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .bind("d0c33333-3333-4333-a333-333333333333", "someone-else", "other-file.png", "image/png", 500, "key2", "uploaded")
        .run();

      const res = await app.request(
        "/api/documents",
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
      expect(body.results.length).toBe(1);
      expect(body.results[0].id).toBe("d0c22222-2222-4222-a222-222222222222");
      expect(body.meta.total).toBe(1);
    });
  });

  describe("GET /api/documents/:id", () => {
    it("should fetch details for own document", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const docId = "d0c44444-4444-4444-a444-444444444444";
      await db
        .prepare(
          "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(docId, testUser.id, "file.png", "image/png", 500, "key", "uploaded")
        .run();

      const res = await app.request(
        `/api/documents/${docId}`,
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
      expect(body.id).toBe(docId);
    });

    it("should return 404 for another user's document", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      // Pre-insert other-user for foreign key constraint
      await db
        .prepare("INSERT INTO users (id, email, name, password_hash, plan) VALUES (?, ?, ?, ?, ?)")
        .bind("other-user", "other@doculens.com", "Other User", "hash", "free")
        .run();

      const docId = "d0c55555-5555-4555-a555-555555555555";
      await db
        .prepare(
          "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(docId, "other-user", "file.png", "image/png", 500, "key", "uploaded")
        .run();

      const res = await app.request(
        `/api/documents/${docId}`,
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
  });

  describe("DELETE /api/documents/:id", () => {
    it("should soft delete document and create audit log", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const docId = "d0c66666-6666-4666-a666-666666666666";
      await db
        .prepare(
          "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(docId, testUser.id, "file.png", "image/png", 500, "key", "uploaded")
        .run();

      const res = await app.request(
        `/api/documents/${docId}`,
        {
          method: "DELETE",
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        },
        { DB: db, KV: kv, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(200);

      // Verify soft delete in D1
      const doc = await db.prepare("SELECT * FROM documents WHERE id = ?").bind(docId).first<any>();
      expect(doc.deleted_at).not.toBeNull();
      expect(doc.status).toBe("deleted");

      // Verify audit log
      const audit = await db.prepare("SELECT * FROM audit_logs WHERE document_id = ?").bind(docId).first<any>();
      expect(audit.action).toBe("deleted");
    });
  });

  describe("POST /api/documents/:id/retry", () => {
    it("should republish queue message and transition status for failed documents", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const docId = "d0c77777-7777-4777-a777-777777777777";
      await db
        .prepare(
          "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status, retry_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(docId, testUser.id, "file.png", "image/png", 500, "key", "failed", 3)
        .run();

      const res = await app.request(
        `/api/documents/${docId}/retry`,
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        },
        { DB: db, KV: kv, OCR_QUEUE: queue, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(200);
      const body = await res.json() as any;
      expect(body.status).toBe("processing");

      // Verify reset in D1
      const doc = await db.prepare("SELECT * FROM documents WHERE id = ?").bind(docId).first<any>();
      expect(doc.status).toBe("uploaded");
      expect(doc.retry_count).toBe(0);
      expect(doc.error_message).toBeNull();
    });

    it("should return 400 for non-failed documents", async () => {
      const HonoJwt = await import("hono/jwt");
      const token = await HonoJwt.sign(
        { sub: testUser.id, email: testUser.email, plan: testUser.plan, exp: Math.floor(Date.now() / 1000) + 3600 },
        jwtSecret
      );

      const docId = "d0c88888-8888-4888-a888-888888888888";
      await db
        .prepare(
          "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(docId, testUser.id, "file.png", "image/png", 500, "key", "uploaded")
        .run();

      const res = await app.request(
        `/api/documents/${docId}/retry`,
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        },
        { DB: db, KV: kv, OCR_QUEUE: queue, JWT_SECRET: jwtSecret } as any
      );

      expect(res.status).toBe(400);
    });
  });
});
