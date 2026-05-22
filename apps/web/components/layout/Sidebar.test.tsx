import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Sidebar } from "./Sidebar";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/",
}));

// Mock useAuth context hook
const mockLogout = vi.fn();
vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    user: {
      name: "Alice Tester",
      email: "alice@example.com",
      plan: "pro",
    },
    logout: mockLogout,
  }),
}));

describe("Sidebar Component (components/layout/Sidebar.tsx)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders brand name and navigation items", () => {
    render(<Sidebar />);
    expect(screen.getByText("Doculens")).toBeInTheDocument();
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Documents")).toBeInTheDocument();
    expect(screen.getByText("Upload")).toBeInTheDocument();
    expect(screen.getByText("Export")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("displays current user name and profile info", () => {
    render(<Sidebar />);
    expect(screen.getByText("Alice Tester")).toBeInTheDocument();
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    // Pro badge is rendered
    expect(screen.getByText(/pro/i)).toBeInTheDocument();
  });

  it("hides labels and branding when collapsed is true", () => {
    const { container } = render(<Sidebar collapsed />);
    // "Doculens" text should not be visible when collapsed
    expect(screen.queryByText("Doculens")).not.toBeInTheDocument();
    // Profile text labels shouldn't be visible
    expect(screen.queryByText("Alice Tester")).not.toBeInTheDocument();
  });

  it("triggers toggle action when expand button is clicked", () => {
    const handleToggle = vi.fn();
    render(<Sidebar onToggleCollapse={handleToggle} />);
    const toggleBtn = screen.getByRole("button", { name: /collapse sidebar/i });
    fireEvent.click(toggleBtn);
    expect(handleToggle).toHaveBeenCalledTimes(1);
  });

  it("calls logout handler when signout is clicked", () => {
    render(<Sidebar />);
    const logoutBtn = screen.getByRole("button", { name: /log out/i });
    fireEvent.click(logoutBtn);
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
