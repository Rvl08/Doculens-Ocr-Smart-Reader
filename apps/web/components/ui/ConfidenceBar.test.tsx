import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ConfidenceBar } from "./ConfidenceBar";

describe("ConfidenceBar Component (components/ui/ConfidenceBar.tsx)", () => {
  it("should render a green bar for high confidence (> 0.8)", () => {
    const { container } = render(<ConfidenceBar value={0.9} />);
    const bar = container.querySelector("[data-testid=\"confidence-bar-fill\"]");
    expect(bar).toBeInTheDocument();
    expect(bar?.getAttribute("class")).toContain("bg-confidence-high");
  });

  it("should render an amber bar for medium confidence (0.5 to 0.8)", () => {
    const { container } = render(<ConfidenceBar value={0.6} />);
    const bar = container.querySelector("[data-testid=\"confidence-bar-fill\"]");
    expect(bar).toBeInTheDocument();
    expect(bar?.getAttribute("class")).toContain("bg-confidence-medium");
  });

  it("should render a red bar for low confidence (< 0.5)", () => {
    const { container } = render(<ConfidenceBar value={0.3} />);
    const bar = container.querySelector("[data-testid=\"confidence-bar-fill\"]");
    expect(bar).toBeInTheDocument();
    expect(bar?.getAttribute("class")).toContain("bg-confidence-low");
  });

  it("should display the percentage correctly (e.g. 0.87 → 87%)", () => {
    render(<ConfidenceBar value={0.87} showBadge />);
    expect(screen.getByText("87%")).toBeInTheDocument();
  });
});
