import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { TopBar } from "./TopBar";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/",
}));

// Mock useAuth context hook
vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    user: {
      name: "Alice Tester",
      email: "alice@example.com",
      plan: "pro",
    },
  }),
}));

describe("TopBar Component (components/layout/TopBar.tsx)", () => {
  it("renders page title correctly", () => {
    render(<TopBar title="Overview Dashboard" />);
    expect(screen.getByRole("heading", { name: "Overview Dashboard" })).toBeInTheDocument();
  });

  it("renders upload documents button by default", () => {
    render(<TopBar />);
    expect(screen.getByRole("button", { name: /upload documents/i })).toBeInTheDocument();
  });

  it("renders default title based on path if title prop is omitted", () => {
    render(<TopBar />);
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
  });
});
