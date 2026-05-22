import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { extractDocumentData, OCR_SYSTEM_PROMPT } from "./ocr";
import { Env } from "../types";

describe("OCR Service Unit Tests", () => {
  const mockEnv: Env = {
    DB: {} as any,
    BUCKET: {} as any,
    KV: {} as any,
    OCR_QUEUE: {} as any,
    JWT_SECRET: "test-jwt-secret",
    OCR_BASE_URL: "https://api.ocr-service.com/v1",
    OCR_MODEL_NAME: "gpt-4o-mini",
    OCR_API_KEY: "test-api-key",
    OCR_PROVIDER: "openai",
    ENVIRONMENT: "test",
    CORS_ORIGIN: "*",
  };

  const sampleBase64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
  const sampleMimeType = "image/png";

  const validResponseData = {
    vendor_name: "Acme Corp",
    vendor_name_confidence: 0.95,
    document_date: "2026-05-20",
    document_date_confidence: 0.9,
    document_type: "invoice",
    document_type_confidence: 0.99,
    document_number: "INV-2026-001",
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
    notes: "Thank you for your business!",
    language_detected: "en",
    low_confidence_areas: [],
    line_items: [
      {
        name: "Premium Widget",
        description: "Widget for enterprise users",
        quantity: 2,
        unit: "pcs",
        unit_price: 50.0,
        total: 100.0,
        confidence: 0.95,
      },
    ],
  };

  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should extract document data successfully with a valid API response", async () => {
    const mockFetch = vi.mocked(fetch);
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify(validResponseData),
            },
          },
        ],
      }),
    } as Response);

    const result = await extractDocumentData(mockEnv, sampleBase64, sampleMimeType);

    expect(mockFetch).toHaveBeenCalledWith(
      "https://api.ocr-service.com/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Authorization": "Bearer test-api-key",
          "Content-Type": "application/json",
        },
      })
    );

    expect(result.vendor_name).toBe("Acme Corp");
    expect(result.total_amount).toBe(110.0);
    expect(result.line_items.length).toBe(1);
    expect(result.line_items[0].name).toBe("Premium Widget");
  });

  it("should strip markdown code fences from the API response and parse correctly", async () => {
    const mockFetch = vi.mocked(fetch);
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        choices: [
          {
            message: {
              content: `\`\`\`json\n${JSON.stringify(validResponseData)}\n\`\`\``,
            },
          },
        ],
      }),
    } as Response);

    const result = await extractDocumentData(mockEnv, sampleBase64, sampleMimeType);
    expect(result.vendor_name).toBe("Acme Corp");
  });

  it("should throw an error if the API returns a non-200 status code", async () => {
    const mockFetch = vi.mocked(fetch);
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
    } as Response);

    await expect(extractDocumentData(mockEnv, sampleBase64, sampleMimeType)).rejects.toThrow(
      "OCR API returned status 500: Internal Server Error"
    );
  });

  it("should throw an error if the API returns empty message content", async () => {
    const mockFetch = vi.mocked(fetch);
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        choices: [
          {
            message: {
              content: "",
            },
          },
        ],
      }),
    } as Response);

    await expect(extractDocumentData(mockEnv, sampleBase64, sampleMimeType)).rejects.toThrow(
      "OCR API returned empty response content"
    );
  });
});
