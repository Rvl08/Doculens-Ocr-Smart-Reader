import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { api } from "./api";
import Cookies from "js-cookie";

// Mock js-cookie
vi.mock("js-cookie", () => {
  let store: Record<string, string> = {};
  return {
    default: {
      get: vi.fn((key: string) => store[key] || null),
      set: vi.fn((key: string, value: string) => {
        store[key] = value;
      }),
      remove: vi.fn((key: string) => {
        delete store[key];
      }),
    },
  };
});

describe("API Client (lib/api.ts)", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
    vi.stubGlobal("window", {
      location: {
        href: "",
      },
    });
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should successfully execute a GET request and return the data property", async () => {
    const mockData = { id: "1", name: "Doc 1" };
    const mockResponse = {
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: mockData }),
    };
    (global.fetch as any).mockResolvedValue(mockResponse);

    const result = await api.get("/documents");
    expect(result).toEqual(mockData);
    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8787/api/documents",
      expect.objectContaining({
        method: "GET",
        headers: expect.any(Object),
      })
    );
  });

  it("should attach Authorization Bearer header when token cookie is present", async () => {
    const token = "mock-jwt-token";
    vi.mocked(Cookies.get).mockReturnValue(token);

    const mockResponse = {
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: "ok" }),
    };
    (global.fetch as any).mockResolvedValue(mockResponse);

    await api.get("/me");

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8787/api/me",
      expect.objectContaining({
        headers: expect.objectContaining({
          "Authorization": `Bearer ${token}`,
        }),
      })
    );
  });

  it("should handle 401 Unauthorized by removing token cookie and redirecting to login", async () => {
    const mockResponse = {
      ok: false,
      status: 401,
      json: async () => ({ success: false, error: { message: "Unauthorized" } }),
    };
    (global.fetch as any).mockResolvedValue(mockResponse);

    await expect(api.get("/documents")).rejects.toThrow("Unauthorized");
    expect(Cookies.remove).toHaveBeenCalledWith("doculens_token");
    expect(window.location.href).toBe("/auth/login/");
  });

  it("should throw a custom error when response is not ok (e.g. 500 Internal Error)", async () => {
    const mockResponse = {
      ok: false,
      status: 500,
      json: async () => ({ success: false, error: { message: "Internal server error" } }),
    };
    (global.fetch as any).mockResolvedValue(mockResponse);

    await expect(api.post("/documents/confirm", {})).rejects.toThrow("Internal server error");
  });

  it("should throw a NETWORK_ERROR when fetch call throws", async () => {
    (global.fetch as any).mockRejectedValue(new Error("Failed to fetch"));

    await expect(api.get("/documents")).rejects.toThrow("NETWORK_ERROR");
  });
});
