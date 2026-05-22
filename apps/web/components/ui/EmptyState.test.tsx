import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EmptyState } from "./EmptyState";

describe("EmptyState Component (components/ui/EmptyState.tsx)", () => {
  it("renders default variant content when props are omitted", () => {
    render(<EmptyState />);
    expect(screen.getByText("No documents yet")).toBeInTheDocument();
    expect(screen.getByText("Upload your first document to get started with AI extraction.")).toBeInTheDocument();
  });

  it("renders correct content for all-processed variant", () => {
    render(<EmptyState variant="all-processed" />);
    expect(screen.getByText("All documents processed!")).toBeInTheDocument();
    expect(screen.getByText("Your processing queue is clear. Great work!")).toBeInTheDocument();
  });

  it("allows custom overrides for title, description and icon", () => {
    render(
      <EmptyState
        title="Custom Title"
        description="Custom Desc"
        icon={<span data-testid="custom-icon">✨</span>}
      />
    );
    expect(screen.getByText("Custom Title")).toBeInTheDocument();
    expect(screen.getByText("Custom Desc")).toBeInTheDocument();
    expect(screen.getByTestId("custom-icon")).toBeInTheDocument();
  });

  it("renders CTA action button and handles clicks", async () => {
    const handleAction = vi.fn();
    render(
      <EmptyState
        action={{ label: "Do Something", onClick: handleAction }}
      />
    );
    const button = screen.getByRole("button", { name: /do something/i });
    expect(button).toBeInTheDocument();
    
    await userEvent.click(button);
    expect(handleAction).toHaveBeenCalledTimes(1);
  });
});
