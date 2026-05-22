import { describe, it, expect, beforeEach } from "vitest";
import { env } from "cloudflare:test";
import {
  getUserByEmail,
  getUserById,
  insertUser,
  getDocumentById,
  listDocuments,
  insertDocument,
  updateDocumentStatus,
  getExtractionByDocumentId,
  insertExtraction,
  updateExtraction,
  getUsage,
  incrementUsage,
  insertAuditLog
} from "./queries";
import { User, Document, Extraction } from "@doculens/shared";

// Helper to clear the database between test runs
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

describe("Database Query Helpers", () => {
  const db = env.DB;

  beforeEach(async () => {
    await clearDatabase(db);
  });

  describe("Users", () => {
    it("should return null for non-existent email", async () => {
      const user = await getUserByEmail(db, "nonexistent@example.com");
      expect(user).toBeNull();
    });

    it("should insert and retrieve a user by email and id", async () => {
      const userData = {
        id: "user_test_123",
        email: "test@example.com",
        name: "Test User",
        avatar_url: "https://avatar.com/test",
        password_hash: "hash123",
        plan: "free" as const
      };

      await insertUser(db, userData);

      const userByEmail = await getUserByEmail(db, "test@example.com");
      expect(userByEmail).not.toBeNull();
      expect(userByEmail!.id).toBe(userData.id);
      expect(userByEmail!.name).toBe(userData.name);
      expect(userByEmail!.email).toBe(userData.email);
      expect(userByEmail!.plan).toBe("free");

      const userById = await getUserById(db, "user_test_123");
      expect(userById).not.toBeNull();
      expect(userById!.email).toBe(userData.email);
    });
  });

  describe("Documents", () => {
    const userId = "user_doc_test";

    beforeEach(async () => {
      await insertUser(db, {
        id: userId,
        email: "doc_test@example.com",
        name: "Doc Tester",
        avatar_url: null,
        password_hash: "hash",
        plan: "free"
      });
    });

    it("should insert and retrieve a document by id", async () => {
      const docId = "doc_test_123";
      const docData = {
        id: docId,
        user_id: userId,
        original_filename: "receipt.jpg",
        file_type: "image/jpeg",
        file_size: 2048,
        r2_key: "uploads/user_doc_test/receipt.jpg",
        status: "pending_upload" as const
      };

      await insertDocument(db, docData);

      const doc = await getDocumentById(db, docId, userId);
      expect(doc).not.toBeNull();
      expect(doc!.original_filename).toBe(docData.original_filename);
      expect(doc!.file_size).toBe(docData.file_size);
      expect(doc!.status).toBe("pending_upload");

      // Attempt to retrieve another user's document should return null
      const nonOwnedDoc = await getDocumentById(db, docId, "other_user");
      expect(nonOwnedDoc).toBeNull();
    });

    it("should update document status", async () => {
      const docId = "doc_update_test";
      await insertDocument(db, {
        id: docId,
        user_id: userId,
        original_filename: "receipt.jpg",
        file_type: "image/jpeg",
        file_size: 2048,
        r2_key: "uploads/receipt.jpg",
        status: "pending_upload"
      });

      await updateDocumentStatus(db, docId, "uploaded");

      const doc = await getDocumentById(db, docId, userId);
      expect(doc!.status).toBe("uploaded");
    });

    it("should list documents with filtering and pagination", async () => {
      // Insert a few documents
      await insertDocument(db, {
        id: "doc_1",
        user_id: userId,
        original_filename: "invoice1.pdf",
        file_type: "application/pdf",
        file_size: 5000,
        r2_key: "r2_1",
        status: "approved"
      });

      await insertDocument(db, {
        id: "doc_2",
        user_id: userId,
        original_filename: "receipt2.png",
        file_type: "image/png",
        file_size: 3000,
        r2_key: "r2_2",
        status: "pending_review"
      });

      // Insert another user's document
      await insertUser(db, {
        id: "other_user",
        email: "other@example.com",
        name: "Other",
        avatar_url: null,
        password_hash: "hash",
        plan: "free"
      });

      await insertDocument(db, {
        id: "doc_3",
        user_id: "other_user",
        original_filename: "other.pdf",
        file_type: "application/pdf",
        file_size: 1000,
        r2_key: "r2_3",
        status: "approved"
      });

      // List documents for original user
      const listAll = await listDocuments(db, userId, {}, { page: 1, limit: 10 });
      expect(listAll.total).toBe(2);
      expect(listAll.results.length).toBe(2);
      expect(listAll.results.map(d => d.id)).toContain("doc_1");
      expect(listAll.results.map(d => d.id)).toContain("doc_2");
      expect(listAll.results.map(d => d.id)).not.toContain("doc_3");

      // Filter by status
      const listPending = await listDocuments(db, userId, { status: "pending_review" }, { page: 1, limit: 10 });
      expect(listPending.total).toBe(1);
      expect(listPending.results[0].id).toBe("doc_2");

      // Search matching filename
      const listSearch = await listDocuments(db, userId, { search: "invoice" }, { page: 1, limit: 10 });
      expect(listSearch.total).toBe(1);
      expect(listSearch.results[0].id).toBe("doc_1");
    });
  });

  describe("Extractions", () => {
    const userId = "user_ext_test";
    const docId = "doc_ext_test";

    beforeEach(async () => {
      await insertUser(db, {
        id: userId,
        email: "ext_test@example.com",
        name: "Ext Tester",
        avatar_url: null,
        password_hash: "hash",
        plan: "free"
      });
      await insertDocument(db, {
        id: docId,
        user_id: userId,
        original_filename: "bill.jpg",
        file_type: "image/jpeg",
        file_size: 4096,
        r2_key: "r2_bill",
        status: "processing"
      });
    });

    it("should insert, retrieve, and update extractions", async () => {
      const extId = "ext_123";
      const extData = {
        id: extId,
        document_id: docId,
        vendor_name: "Supermarket Inc",
        vendor_name_confidence: 0.95,
        total_amount: 150000,
        total_amount_confidence: 0.99,
        currency: "IDR",
        is_manually_reviewed: 0
      };

      await insertExtraction(db, extData);

      const ext = await getExtractionByDocumentId(db, docId);
      expect(ext).not.toBeNull();
      expect(ext!.vendor_name).toBe("Supermarket Inc");
      expect(ext!.total_amount).toBe(150000);
      expect(ext!.is_manually_reviewed).toBe(0);

      // Perform update
      await updateExtraction(db, extId, {
        vendor_name: "Supermarket Inc Updated",
        total_amount: 160000,
        is_manually_reviewed: 1,
        reviewed_by: userId,
        reviewed_at: "2026-05-20T21:00:00Z"
      });

      const updated = await getExtractionByDocumentId(db, docId);
      expect(updated!.vendor_name).toBe("Supermarket Inc Updated");
      expect(updated!.total_amount).toBe(160000);
      expect(updated!.is_manually_reviewed).toBe(1);
      expect(updated!.reviewed_by).toBe(userId);
    });
  });

  describe("Usage Tracking & Audit", () => {
    const userId = "user_usage_test";

    beforeEach(async () => {
      await insertUser(db, {
        id: userId,
        email: "usage_test@example.com",
        name: "Usage Tester",
        avatar_url: null,
        password_hash: "hash",
        plan: "free"
      });
    });

    it("should increment and track monthly usage", async () => {
      const period = "2026-05";

      // Initially usage is null
      let usage = await getUsage(db, userId, period);
      expect(usage).toBeNull();

      // First increment (should insert row and set count to 1)
      await incrementUsage(db, userId, period);
      usage = await getUsage(db, userId, period);
      expect(usage).not.toBeNull();
      expect(usage!.documents_processed).toBe(1);

      // Second increment (should update row count to 2)
      await incrementUsage(db, userId, period);
      usage = await getUsage(db, userId, period);
      expect(usage!.documents_processed).toBe(2);
    });

    it("should insert audit logs without errors", async () => {
      const logData = {
        id: "audit_123",
        user_id: userId,
        document_id: null,
        action: "login",
        metadata_json: JSON.stringify({ device: "mobile" }),
        ip_address: "127.0.0.1",
        user_agent: "Mozilla"
      };

      await expect(insertAuditLog(db, logData)).resolves.not.toThrow();
    });
  });
});
