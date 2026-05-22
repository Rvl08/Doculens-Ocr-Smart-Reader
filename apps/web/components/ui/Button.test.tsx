import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "./Button";

describe("Button Component (components/ui/Button.tsx)", () => {
  it("should render children text correctly", () => {
    render(<Button>Click Me</Button>);
    expect(screen.getByText("Click Me")).toBeInTheDocument();
  });

  it("should support primary variant by default or when specified", () => {
    render(<Button variant="primary">Click Me</Button>);
    expect(screen.getByRole("button")).toHaveClass("bg-primary");
  });

  it("should trigger onClick when clicked", async () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click Me</Button>);
    
    await userEvent.click(screen.getByRole("button"));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("should not trigger onClick and show spinner when isLoading=true", async () => {
    const handleClick = vi.fn();
    render(<Button isLoading onClick={handleClick}>Click Me</Button>);

    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    // The text should be hidden or replaced
    expect(screen.queryByText("Click Me")).not.toBeInTheDocument();
    // Spinner should be visible (e.g. data-testid="spinner" or a svg)
    expect(screen.getByTestId("button-spinner")).toBeInTheDocument();

    await userEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it("should be disabled when disabled prop is true", async () => {
    const handleClick = vi.fn();
    render(<Button disabled onClick={handleClick}>Click Me</Button>);

    const button = screen.getByRole("button");
    expect(button).toBeDisabled();

    await userEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });
});
