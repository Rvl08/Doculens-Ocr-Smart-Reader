import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import NotFound from "./not-found";

// Mock next/link
vi.mock("next/link", () => {
  return {
    default: ({ children, href }: { children: React.ReactNode; href: string }) => (
      <a href={href}>{children}</a>
    ),
  };
});

describe("NotFound Page", () => {
  it("renders the 404 text and illustration correctly", () => {
    render(<NotFound />);
    
    // Check 404 heading
    expect(screen.getByText("404")).toBeInTheDocument();
    expect(screen.getByText("Page Not Found")).toBeInTheDocument();
    expect(screen.getByText(/Sorry, we couldn't find the page/i)).toBeInTheDocument();
    
    // Check navigation buttons/links
    const dashboardLink = screen.getByRole("link", { name: /Back to Dashboard/i });
    expect(dashboardLink).toBeInTheDocument();
    expect(dashboardLink).toHaveAttribute("href", "/dashboard/");

    const landingLink = screen.getByRole("link", { name: /Go to Landing Page/i });
    expect(landingLink).toBeInTheDocument();
    expect(landingLink).toHaveAttribute("href", "/");
  });
});
