import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { ToastProvider, useToast } from "./Toast";

// Helper component to trigger toasts
const TestComponent: React.FC = () => {
  const toast = useToast();
  return (
    <div>
      <button onClick={() => toast.success("Success msg")}>Success</button>
      <button onClick={() => toast.error("Error msg")}>Error</button>
      <button onClick={() => toast.info("Info msg")}>Info</button>
    </div>
  );
};

describe("Toast System (components/ui/Toast.tsx)", () => {
  beforeEach(() => {
    vi.stubGlobal("crypto", {
      randomUUID: () => Math.random().toString(36).substring(2),
    });
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should throw error if useToast is used outside ToastProvider", () => {
    const BadComponent = () => {
      useToast();
      return null;
    };
    // Suppress console.error during this boundary test
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<BadComponent />)).toThrow("useToast must be used within a ToastProvider");
    spy.mockRestore();
  });

  it("should render success toast when success helper is clicked", () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );

    const btn = screen.getByText("Success");
    fireEvent.click(btn);

    const toast = screen.getByRole("alert");
    expect(toast).toBeInTheDocument();
    expect(toast).toHaveTextContent("Success msg");
    expect(screen.getByTestId("toast-success")).toBeInTheDocument();
  });

  it("should render error and info toasts with appropriate content", () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );

    fireEvent.click(screen.getByText("Error"));
    expect(screen.getByTestId("toast-error")).toBeInTheDocument();
    expect(screen.getByText("Error msg")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Info"));
    expect(screen.getByTestId("toast-info")).toBeInTheDocument();
    expect(screen.getByText("Info msg")).toBeInTheDocument();
  });

  it("should auto-dismiss toast after 4 seconds", () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );

    fireEvent.click(screen.getByText("Success"));
    expect(screen.getByRole("alert")).toBeInTheDocument();

    // Fast-forward time by 4000ms
    act(() => {
      vi.advanceTimersByTime(4000);
    });

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("should dismiss toast when close button is clicked", () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );

    fireEvent.click(screen.getByText("Success"));
    expect(screen.getByRole("alert")).toBeInTheDocument();

    const closeBtn = screen.getByRole("button", { name: /dismiss/i });
    fireEvent.click(closeBtn);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
