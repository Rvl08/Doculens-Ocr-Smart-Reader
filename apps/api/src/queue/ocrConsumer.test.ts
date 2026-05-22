import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { env } from "cloudflare:test";
import { ocrQueueConsumer } from "./ocrConsumer";
import * as ocrService from "../services/ocr";
import { insertUser, insertDocument, getDocumentById, getExtractionByDocumentId, getLineItemsByExtractionId } from "../db/queries";

// Helper to clear the database
async function clearDatabase(db: D1Database) {
  await db.batch([
    db.prepare("DELETE FROM line_items"),
    db.prepare("DELETE FROM extractions"),
    db.prepare("DELETE FROM documents"),
    db.prepare("DELETE FROM users"),
  ]);
}

describe("OCR Queue Consumer Integration Tests", () => {
  const db = env.DB;
  const bucket = env.BUCKET;
  const userId = "user-ocr-consumer-test";
  const docId = "doc-ocr-consumer-test";
  const r2Key = `${userId}/${docId}/original.png`;

  beforeEach(async () => {
    await clearDatabase(db);

    // Seed a mock user (mandatory due to foreign key constraints on documents)
    await insertUser(db, {
      id: userId,
      email: "ocr_consumer_test@example.com",
      name: "OCR Consumer Tester",
      avatar_url: null,
      password_hash: "hash",
      plan: "free",
    });

    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should process document successfully, insert extraction/line-items and transition status to pending_review", async () => {
    // 1. Arrange
    await insertDocument(db, {
      id: docId,
      user_id: userId,
      original_filename: "receipt.png",
      file_type: "image/png",
      file_size: 1024,
      r2_key: r2Key,
      status: "uploaded",
    });

    // Write dummy file to R2
    const dummyFileBuffer = new Uint8Array([1, 2, 3, 4]).buffer;
    await bucket.put(r2Key, dummyFileBuffer);

    // Mock OCR Vision Service response
    const mockOcrResult = {
      vendor_name: "Starbucks",
      vendor_name_confidence: 0.98,
      document_date: "2026-05-20",
      document_date_confidence: 0.95,
      document_type: "receipt" as const,
      document_type_confidence: 0.99,
      document_number: "SBX-1234",
      document_number_confidence: 0.9,
      currency: "USD",
      currency_confidence: 0.99,
      subtotal: 5.5,
      subtotal_confidence: 0.95,
      tax_amount: 0.5,
      tax_amount_confidence: 0.95,
      total_amount: 6.0,
      total_amount_confidence: 0.99,
      payment_method: "credit_card",
      payment_method_confidence: 0.95,
      notes: "Tall Latte",
      language_detected: "en",
      low_confidence_areas: [],
      line_items: [
        {
          name: "Caffe Latte",
          description: "Tall Size",
          quantity: 1,
          unit: "cup",
          unit_price: 5.5,
          total: 5.5,
          confidence: 0.98,
        },
      ],
    };

    const extractDocumentDataSpy = vi
      .spyOn(ocrService, "extractDocumentData")
      .mockResolvedValueOnce(mockOcrResult);

    const ackSpy = vi.fn();
    const retrySpy = vi.fn();

    const mockMessage = {
      id: "msg-test-id-1",
      body: {
        documentId: docId,
        r2Key: r2Key,
        userId: userId,
        fileType: "image/png",
      },
      ack: ackSpy,
      retry: retrySpy,
    };

    const mockBatch = {
      queue: "doculens-ocr-queue",
      messages: [mockMessage],
      retryAll: vi.fn(),
    };

    // 2. Act
    await ocrQueueConsumer(mockBatch as any, {
      ...env,
      DB: db,
      BUCKET: bucket,
    } as any);

    // 3. Assert
    expect(extractDocumentDataSpy).toHaveBeenCalled();
    expect(ackSpy).toHaveBeenCalled();
    expect(retrySpy).not.toHaveBeenCalled();

    // Check D1 document status updated to pending_review
    const doc = await getDocumentById(db, docId, userId);
    expect(doc).not.toBeNull();
    expect(doc!.status).toBe("pending_review");
    expect(doc!.error_message).toBeNull();

    // Check extraction table record
    const ext = await getExtractionByDocumentId(db, docId);
    expect(ext).not.toBeNull();
    expect(ext!.vendor_name).toBe("Starbucks");
    expect(ext!.total_amount).toBe(6.0);
    expect(ext!.is_manually_reviewed).toBe(0);

    // Check line items record
    const items = await getLineItemsByExtractionId(db, ext!.id);
    expect(items.length).toBe(1);
    expect(items[0].name).toBe("Caffe Latte");
    expect(items[0].total).toBe(5.5);
  });

  it("should set document status to failed and call message.retry() if OCR extraction service throws an error", async () => {
    // 1. Arrange
    await insertDocument(db, {
      id: docId,
      user_id: userId,
      original_filename: "receipt.png",
      file_type: "image/png",
      file_size: 1024,
      r2_key: r2Key,
      status: "uploaded",
    });

    // Write dummy file to R2
    const dummyFileBuffer = new Uint8Array([1, 2, 3, 4]).buffer;
    await bucket.put(r2Key, dummyFileBuffer);

    // Mock OCR Vision Service to throw an error
    const extractDocumentDataSpy = vi
      .spyOn(ocrService, "extractDocumentData")
      .mockRejectedValueOnce(new Error("API Rate Limit Exceeded"));

    const ackSpy = vi.fn();
    const retrySpy = vi.fn();

    const mockMessage = {
      id: "msg-test-id-2",
      body: {
        documentId: docId,
        r2Key: r2Key,
        userId: userId,
        fileType: "image/png",
      },
      ack: ackSpy,
      retry: retrySpy,
    };

    const mockBatch = {
      queue: "doculens-ocr-queue",
      messages: [mockMessage],
      retryAll: vi.fn(),
    };

    // 2. Act
    await ocrQueueConsumer(mockBatch as any, {
      ...env,
      DB: db,
      BUCKET: bucket,
    } as any);

    // 3. Assert
    expect(extractDocumentDataSpy).toHaveBeenCalled();
    expect(ackSpy).not.toHaveBeenCalled();
    expect(retrySpy).toHaveBeenCalled();

    // Check D1 document status updated to failed and has error message
    const doc = await getDocumentById(db, docId, userId);
    expect(doc).not.toBeNull();
    expect(doc!.status).toBe("failed");
    expect(doc!.error_message).toContain("API Rate Limit Exceeded");
  });
});
