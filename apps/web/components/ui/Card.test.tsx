import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Card } from "./Card";

describe("Card Component (components/ui/Card.tsx)", () => {
  it("renders children content correctly", () => {
    render(<Card>Card Content</Card>);
    expect(screen.getByText("Card Content")).toBeInTheDocument();
  });

  it("applies padding variants correctly", () => {
    const { container: defaultCard } = render(<Card>Default</Card>);
    expect(defaultCard.firstChild).toHaveClass("p-6");

    const { container: smCard } = render(<Card padding="sm">Small</Card>);
    expect(smCard.firstChild).toHaveClass("p-4");

    const { container: lgCard } = render(<Card padding="lg">Large</Card>);
    expect(lgCard.firstChild).toHaveClass("p-8");

    const { container: noneCard } = render(<Card padding="none">None</Card>);
    expect(noneCard.firstChild).not.toHaveClass("p-4");
    expect(noneCard.firstChild).not.toHaveClass("p-6");
    expect(noneCard.firstChild).not.toHaveClass("p-8");
  });

  it("applies hoverable classes when prop is set", () => {
    const { container: nonHoverable } = render(<Card>No Hover</Card>);
    expect(nonHoverable.firstChild).not.toHaveClass("cursor-pointer");

    const { container: hoverable } = render(<Card hoverable>Hover</Card>);
    expect(hoverable.firstChild).toHaveClass("cursor-pointer");
    expect(hoverable.firstChild).toHaveClass("hover:shadow-md");
  });

  it("allows overriding className", () => {
    const { container } = render(<Card className="custom-class">Content</Card>);
    expect(container.firstChild).toHaveClass("custom-class");
  });
});
