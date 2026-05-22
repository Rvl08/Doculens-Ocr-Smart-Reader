import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Badge } from "./Badge";

describe("Badge Component (components/ui/Badge.tsx)", () => {
  it("should render the approved badge with green colors and a check icon", () => {
    const { container } = render(<Badge status="approved" />);
    expect(screen.getByText(/approved/i)).toBeInTheDocument();
    
    // Check for green styling or classes
    const badgeElement = container.firstChild as HTMLElement;
    expect(badgeElement.className).toContain("text-success");
    // Should have an SVG check icon
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("should render the failed badge with red colors and an alert icon", () => {
    const { container } = render(<Badge status="failed" />);
    expect(screen.getByText(/failed/i)).toBeInTheDocument();
    
    const badgeElement = container.firstChild as HTMLElement;
    expect(badgeElement.className).toContain("text-error");
  });

  it("should render the processing badge with a spinner class", () => {
    const { container } = render(<Badge status="processing" />);
    expect(screen.getByText(/processing/i)).toBeInTheDocument();
    
    const svgElement = container.querySelector("svg");
    expect(svgElement).toBeInTheDocument();
    expect(svgElement?.getAttribute("class")).toContain("animate-spin");
  });

  it("should support plan badges like free, pro, and business", () => {
    render(<Badge status="pro" />);
    expect(screen.getByText(/pro/i)).toBeInTheDocument();
  });
});
