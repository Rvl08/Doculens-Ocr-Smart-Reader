import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useUpload } from "./useUpload";
import { api } from "../lib/api";

// Mock the API client
vi.mock("../lib/api", () => ({
  api: {
    post: vi.fn(),
  },
}));

describe("useUpload Hook (hooks/useUpload.ts)", () => {
  let file1: File;
  let file2: File;
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    vi.resetAllMocks();
    
    file1 = new File(["test-content-1"], "invoice.pdf", { type: "application/pdf" });
    file2 = new File(["test-content-2"], "receipt.png", { type: "image/png" });

    // Mock global fetch for R2 uploads
    originalFetch = global.fetch;
    global.fetch = vi.fn().mockImplementation(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        text: () => Promise.resolve("Success"),
      } as Response)
    );
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("should initialize with an empty queue and correct default states", () => {
    const { result } = renderHook(() => useUpload());

    expect(result.current.files).toEqual([]);
    expect(result.current.isUploading).toBe(false);
    expect(result.current.isSuccess).toBe(false);
  });

  it("should push multiple files into the upload queue with idle status", () => {
    const { result } = renderHook(() => useUpload());

    act(() => {
      result.current.addFiles([file1, file2]);
    });

    expect(result.current.files.length).toBe(2);
    expect(result.current.files[0]).toMatchObject({
      file: file1,
      progress: 0,
      status: "idle",
      error: undefined,
    });
    expect(result.current.files[0].id).toBeDefined();
    expect(result.current.files[1].file).toBe(file2);
  });

  it("should allow removing individual files from the queue", () => {
    const { result } = renderHook(() => useUpload());

    act(() => {
      result.current.addFiles([file1, file2]);
    });

    const file1Id = result.current.files[0].id;

    act(() => {
      result.current.removeFile(file1Id);
    });

    expect(result.current.files.length).toBe(1);
    expect(result.current.files[0].file).toBe(file2);
  });

  it("should successfully execute full direct-to-R2 upload workflow for all idle files", async () => {
    // Mock API responses
    vi.mocked(api.post).mockImplementation((path) => {
      if (path === "/documents/presign") {
        return Promise.resolve({
          documentId: "mock-doc-uuid",
          presignedUrl: "https://r2.mock/upload/invoice.pdf?sig=123",
          r2Key: "mock-user/uuid/original.pdf",
        });
      }
      if (path === "/documents/confirm") {
        return Promise.resolve({
          documentId: "mock-doc-uuid",
          status: "processing",
        });
      }
      return Promise.reject(new Error("Unknown endpoint"));
    });

    const { result } = renderHook(() => useUpload());

    act(() => {
      result.current.addFiles([file1]);
    });

    await act(async () => {
      await result.current.uploadAll();
    });

    // Check that api.post was called for presigning
    expect(api.post).toHaveBeenCalledWith("/documents/presign", {
      filename: "invoice.pdf",
      fileType: "application/pdf",
      fileSize: file1.size,
    });

    // Check that direct R2 PUT fetch occurred
    expect(global.fetch).toHaveBeenCalledWith(
      "https://r2.mock/upload/invoice.pdf?sig=123",
      expect.objectContaining({
        method: "PUT",
        body: file1,
        headers: {
          "Content-Type": "application/pdf",
        },
      })
    );

    // Check that api.post was called for confirmation
    expect(api.post).toHaveBeenCalledWith("/documents/confirm", {
      documentId: "mock-doc-uuid",
    });

    // Queue states should all be done
    expect(result.current.files[0].status).toBe("done");
    expect(result.current.files[0].progress).toBe(100);
    expect(result.current.isSuccess).toBe(true);
    expect(result.current.isUploading).toBe(false);
  });

  it("should gracefully handle and recover from R2 network upload failures", async () => {
    // Mock presign success but direct R2 put failure
    vi.mocked(api.post).mockResolvedValue({
      documentId: "mock-doc-uuid",
      presignedUrl: "https://r2.mock/upload/invoice.pdf?sig=123",
      r2Key: "mock-user/uuid/original.pdf",
    });

    // R2 PUT fails
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
    } as Response);

    const { result } = renderHook(() => useUpload());

    act(() => {
      result.current.addFiles([file1]);
    });

    await act(async () => {
      await result.current.uploadAll();
    });

    // File card status should transition to error
    expect(result.current.files[0].status).toBe("error");
    expect(result.current.files[0].error).toBe("Upload failed (R2 Network Error)");
    expect(result.current.isSuccess).toBe(false);
    expect(result.current.isUploading).toBe(false);
  });

  it("should support retrying individual failed files", async () => {
    // Mock API endpoints
    let confirmCalled = false;
    vi.mocked(api.post).mockImplementation((path) => {
      if (path === "/documents/presign") {
        return Promise.resolve({
          documentId: "mock-doc-uuid",
          presignedUrl: "https://r2.mock/upload/invoice.pdf?sig=123",
          r2Key: "mock-user/uuid/original.pdf",
        });
      }
      if (path === "/documents/confirm") {
        confirmCalled = true;
        return Promise.resolve({
          documentId: "mock-doc-uuid",
          status: "processing",
        });
      }
      return Promise.reject(new Error("Unknown endpoint"));
    });

    // Initially make R2 put fail
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 500,
    } as Response);

    const { result } = renderHook(() => useUpload());

    act(() => {
      result.current.addFiles([file1]);
    });

    await act(async () => {
      await result.current.uploadAll();
    });

    expect(result.current.files[0].status).toBe("error");
    expect(confirmCalled).toBe(false);

    // Now make R2 put succeed on retry
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: () => Promise.resolve("Success"),
    } as Response);

    const file1Id = result.current.files[0].id;

    await act(async () => {
      await result.current.retryFile(file1Id);
    });

    expect(result.current.files[0].status).toBe("done");
    expect(result.current.files[0].progress).toBe(100);
    expect(confirmCalled).toBe(true);
  });
});
