import { describe, it, expect } from "vitest";
import { generateCsv } from "./export";
import { DocumentWithExtraction } from "@doculens/shared";

describe("CSV Export Service Unit Tests", () => {
  const mockDocuments: DocumentWithExtraction[] = [
    {
      id: "doc-1",
      user_id: "user-1",
      original_filename: "receipt1.png",
      file_type: "image/png",
      file_size: 1024,
      r2_key: "r2-1",
      thumbnail_r2_key: null,
      status: "approved",
      retry_count: 0,
      error_message: null,
      created_at: "2026-05-20T10:00:00.000Z",
      updated_at: "2026-05-20T10:05:00.000Z",
      deleted_at: null,
      extraction: {
        id: "ext-1",
        document_id: "doc-1",
        ai_result_json: null,
        vendor_name: "Acme, Inc.", // comma needs escaping
        vendor_name_confidence: 0.95,
        document_date: "2026-05-19",
        document_date_confidence: 0.9,
        document_type: "invoice",
        document_type_confidence: 0.99,
        document_number: 'INV-"123"', // quote needs escaping
        document_number_confidence: 0.95,
        currency: "USD",
        currency_confidence: 0.99,
        subtotal: 100.0,
        subtotal_confidence: 0.95,
        tax_amount: 10.0,
        tax_amount_confidence: 0.95,
        total_amount: 110.0,
        total_amount_confidence: 0.98,
        payment_method: "credit_card",
        payment_method_confidence: 0.9,
        notes: "Test notes",
        language_detected: "en",
        low_confidence_areas_json: null,
        is_manually_reviewed: 1,
        reviewed_at: null,
        reviewed_by: null,
        processing_started_at: null,
        processing_completed_at: null,
        created_at: "2026-05-20T10:01:00.000Z",
        updated_at: "2026-05-20T10:01:00.000Z",
      },
    },
    {
      id: "doc-2",
      user_id: "user-1",
      original_filename: "receipt2.png",
      file_type: "image/png",
      file_size: 2048,
      r2_key: "r2-2",
      thumbnail_r2_key: null,
      status: "pending_review",
      retry_count: 0,
      error_message: null,
      created_at: "2026-05-20T11:00:00.000Z",
      updated_at: "2026-05-20T11:00:00.000Z",
      deleted_at: null,
      extraction: null, // Null extraction scenario
    },
  ];

  it("should start with a UTF-8 BOM", () => {
    const csv = generateCsv([]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
  });

  it("should output the correct header row", () => {
    const csv = generateCsv([]);
    // Remove BOM for validation
    const cleanCsv = csv.replace(/^\uFEFF/, "");
    const lines = cleanCsv.split("\n");
    const expectedHeaders = "vendor_name,document_date,document_type,document_number,currency,subtotal,tax_amount,total_amount,payment_method,status,upload_date";
    expect(lines[0].trim()).toBe(expectedHeaders);
  });

  it("should correctly escape commas, quotes and handle null values", () => {
    const csv = generateCsv(mockDocuments);
    const cleanCsv = csv.replace(/^\uFEFF/, "");
    const lines = cleanCsv.split("\n");

    // 1 header + 2 data rows + 1 trailing newline or 3 lines total
    expect(lines.length).toBeGreaterThanOrEqual(3);

    // Row 1 assertions
    const row1 = lines[1];
    // Acme, Inc. should become "Acme, Inc."
    expect(row1).toContain('"Acme, Inc."');
    // INV-"123" should become "INV-""123"""
    expect(row1).toContain('"INV-""123"""');
    expect(row1).toContain("USD");
    expect(row1).toContain("100");
    expect(row1).toContain("110");
    expect(row1).toContain("approved");

    // Row 2 assertions (Null extraction fields should be empty)
    const row2 = lines[2];
    expect(row2.startsWith(",,,,,,,,,,")).toBe(false); // check that the status is present
    expect(row2).toContain("pending_review");
  });
});
