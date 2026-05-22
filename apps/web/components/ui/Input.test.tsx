import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Input } from "./Input";

describe("Input Component (components/ui/Input.tsx)", () => {
  it("renders with label and placeholder", () => {
    render(<Input label="Test Label" placeholder="Test Placeholder" />);
    expect(screen.getByText("Test Label")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Test Placeholder")).toBeInTheDocument();
  });

  it("renders error message and applies error class", () => {
    const { container } = render(<Input error="Test Error" />);
    expect(screen.getByText("Test Error")).toBeInTheDocument();
    const input = container.querySelector("input");
    expect(input?.className).toContain("border-error");
  });

  it("renders helper text when no error is present", () => {
    render(<Input helperText="Test Helper" />);
    expect(screen.getByText("Test Helper")).toBeInTheDocument();
  });

  it("does not render helper text when error is present", () => {
    render(<Input helperText="Test Helper" error="Test Error" />);
    expect(screen.queryByText("Test Helper")).not.toBeInTheDocument();
    expect(screen.getByText("Test Error")).toBeInTheDocument();
  });

  it("applies icon classes", () => {
    const { container } = render(<Input icon={<span>🔑</span>} />);
    const input = container.querySelector("input");
    expect(input?.className).toContain("pl-11");
  });

  it("supports right element rendering", () => {
    render(<Input rightElement={<span>Button</span>} />);
    expect(screen.getByText("Button")).toBeInTheDocument();
  });

  it("is disabled when disabled prop is true", () => {
    render(<Input disabled placeholder="Disabled input" />);
    const input = screen.getByPlaceholderText("Disabled input");
    expect(input).toBeDisabled();
  });
});
