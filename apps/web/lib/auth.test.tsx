import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { AuthProvider, useAuth } from "./auth";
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

// Mock the API client
vi.mock("./api", () => {
  return {
    api: {
      get: vi.fn(),
      post: vi.fn(),
    },
  };
});

describe("Auth State Management (lib/auth.tsx)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Clear cookies store
    vi.mocked(Cookies.get).mockReturnValue(null);
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <AuthProvider>{children}</AuthProvider>
  );

  it("should initialize with isAuthenticated=false, user=null, and isLoading=false when no token is present", () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it("should try to load user profile on mount if token cookie exists", async () => {
    const token = "valid-token";
    const mockUser = { id: "user-123", email: "test@example.com", name: "Test User", plan: "free" as const };
    vi.mocked(Cookies.get).mockReturnValue(token);
    vi.mocked(api.get).mockResolvedValue(mockUser);

    let renderResult: any;
    await act(async () => {
      renderResult = renderHook(() => useAuth(), { wrapper });
    });

    const { result } = renderResult;
    expect(api.get).toHaveBeenCalledWith("/auth/me");
    expect(result.current.user).toEqual(mockUser);
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isLoading).toBe(false);
  });

  it("should clear session if profile fetch fails on mount", async () => {
    const token = "invalid-token";
    vi.mocked(Cookies.get).mockReturnValue(token);
    vi.mocked(api.get).mockRejectedValue(new Error("Token expired"));

    let renderResult: any;
    await act(async () => {
      renderResult = renderHook(() => useAuth(), { wrapper });
    });

    const { result } = renderResult;
    expect(Cookies.remove).toHaveBeenCalledWith("doculens_token");
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it("login() should set cookie and update state", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    const mockUser = { id: "user-123", email: "test@example.com", name: "Test User", plan: "pro" as const };
    const token = "new-jwt-token";

    act(() => {
      result.current.login(token, mockUser);
    });

    expect(Cookies.set).toHaveBeenCalledWith("doculens_token", token, expect.objectContaining({
      sameSite: "Strict",
      secure: true,
    }));
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user).toEqual(mockUser);
  });

  it("logout() should call API, clear cookie, redirect and reset state", async () => {
    const token = "active-token";
    const mockUser = { id: "user-123", email: "test@example.com", name: "Test User", plan: "free" as const };
    vi.mocked(Cookies.get).mockReturnValue(token);
    vi.mocked(api.get).mockResolvedValue(mockUser);

    let renderResult: any;
    await act(async () => {
      renderResult = renderHook(() => useAuth(), { wrapper });
    });

    const { result } = renderResult;
    expect(result.current.isAuthenticated).toBe(true);

    vi.stubGlobal("window", {
      location: {
        href: "",
      },
    });

    await act(async () => {
      await result.current.logout();
    });

    expect(api.post).toHaveBeenCalledWith("/auth/logout");
    expect(Cookies.remove).toHaveBeenCalledWith("doculens_token");
    expect(window.location.href).toBe("/auth/login/");
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();

    vi.unstubAllGlobals();
  });
});
