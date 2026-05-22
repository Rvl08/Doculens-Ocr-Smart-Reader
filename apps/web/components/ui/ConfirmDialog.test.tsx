import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConfirmDialog } from "./ConfirmDialog";

describe("ConfirmDialog Component (components/ui/ConfirmDialog.tsx)", () => {
  const defaultProps = {
    isOpen: true,
    title: "Delete item?",
    description: "This cannot be undone.",
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
  };

  it("does not render when isOpen is false", () => {
    render(<ConfirmDialog {...defaultProps} isOpen={false} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders correct title and description", () => {
    render(<ConfirmDialog {...defaultProps} />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Delete item?")).toBeInTheDocument();
    expect(screen.getByText("This cannot be undone.")).toBeInTheDocument();
  });

  it("calls onCancel when cancel button is clicked", async () => {
    const handleCancel = vi.fn();
    render(<ConfirmDialog {...defaultProps} onCancel={handleCancel} />);
    
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(handleCancel).toHaveBeenCalledTimes(1);
  });

  it("calls onConfirm when confirm button is clicked", async () => {
    const handleConfirm = vi.fn();
    render(<ConfirmDialog {...defaultProps} onConfirm={handleConfirm} />);
    
    await userEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(handleConfirm).toHaveBeenCalledTimes(1);
  });

  it("applies destructive classes when isDestructive is true", () => {
    const { container } = render(<ConfirmDialog {...defaultProps} isDestructive />);
    // Check if the svg or warning icon is present
    expect(container.querySelector("svg")).toBeInTheDocument();
    // Confirm button should have the destructive class/variant
    const confirmBtn = screen.getByRole("button", { name: "Confirm" });
    expect(confirmBtn).toHaveClass("bg-error");
  });

  it("disables buttons and shows spinner when isLoading is true", () => {
    render(<ConfirmDialog {...defaultProps} isLoading />);
    
    const buttons = screen.getAllByRole("button");
    const cancelBtn = buttons[0];
    const confirmBtn = buttons[1];
    
    expect(confirmBtn).toBeDisabled();
    expect(cancelBtn).toBeDisabled();
    // Button spinner should be present inside confirm button
    expect(confirmBtn.querySelector(".animate-spin")).toBeInTheDocument();
  });
});
