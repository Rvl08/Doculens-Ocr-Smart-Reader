import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { AppLayout } from "./AppLayout";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/",
  useRouter: () => ({
    push: mockPush,
  }),
}));

// Mock useAuth context hook with dynamic states
let mockAuth = {
  isAuthenticated: true,
  isLoading: false,
  user: {
    name: "Alice Tester",
    email: "alice@example.com",
    plan: "pro",
  },
};

vi.mock("@/lib/auth", () => ({
  useAuth: () => mockAuth,
}));

describe("AppLayout Component (components/layout/AppLayout.tsx)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth = {
      isAuthenticated: true,
      isLoading: false,
      user: {
        name: "Alice Tester",
        email: "alice@example.com",
        plan: "pro",
      },
    };
  });

  it("renders children content and workspace layout when authenticated", () => {
    render(<AppLayout>Workspace Main Child Content</AppLayout>);
    expect(screen.getByText("Workspace Main Child Content")).toBeInTheDocument();
    expect(screen.getByText("Doculens")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
  });

  it("renders fallback workspace loading indicator when auth context is loading", () => {
    mockAuth.isLoading = true;
    render(<AppLayout>Content</AppLayout>);
    expect(screen.getByText(/loading your workspace/i)).toBeInTheDocument();
    expect(screen.queryByText("Doculens")).not.toBeInTheDocument();
  });

  it("redirects unauthenticated users to login immediately", () => {
    mockAuth.isAuthenticated = false;
    mockAuth.isLoading = false;
    render(<AppLayout>Content</AppLayout>);
    expect(mockPush).toHaveBeenCalledWith("/auth/login/");
  });
});
