import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RegisterPage from "./page";
import { api } from "@/lib/api";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

// Mock the API client
vi.mock("@/lib/api", () => ({
  api: {
    post: vi.fn(),
  },
}));

describe("Register Page (/auth/register/page.tsx)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the register form elements", () => {
    render(<RegisterPage />);

    expect(screen.getByRole("heading", { name: /create your free account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/work email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^confirm password$/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create account/i })).toBeInTheDocument();
    expect(screen.getByText(/already have an account\?/i)).toBeInTheDocument();
  });

  it("shows validation errors on empty form submission", async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    const submitBtn = screen.getByRole("button", { name: /create account/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/name must be at least 2 characters long/i)).toBeInTheDocument();
      expect(screen.getByText(/invalid email address/i)).toBeInTheDocument();
      expect(screen.getByText(/password must be at least 8 characters long/i)).toBeInTheDocument();
      expect(screen.getByText(/confirm password is required/i)).toBeInTheDocument();
    });
  });

  it("shows error when passwords do not match", async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    const nameInput = screen.getByLabelText(/full name/i);
    const emailInput = screen.getByLabelText(/work email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmPasswordInput = screen.getByLabelText(/^confirm password$/i);
    const submitBtn = screen.getByRole("button", { name: /create account/i });

    await user.type(nameInput, "Jane Doe");
    await user.type(emailInput, "jane@example.com");
    await user.type(passwordInput, "Password123");
    await user.type(confirmPasswordInput, "Password321");
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });

  it("updates password requirement pills on input change", async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    const passwordInput = screen.getByLabelText(/^password$/i);

    // Initial state: pills have unmatched classes
    const charPill = screen.getByText("8+ chars");
    const numPill = screen.getByText("1 number");
    const upPill = screen.getByText("1 uppercase");

    expect(charPill).not.toHaveClass("bg-success/10", "bg-emerald-50");
    expect(numPill).not.toHaveClass("bg-success/10", "bg-emerald-50");
    expect(upPill).not.toHaveClass("bg-success/10", "bg-emerald-50");

    // Type 7 chars, no number, uppercase
    await user.type(passwordInput, "Abcdefg");
    expect(charPill).not.toHaveClass("bg-success/10", "bg-emerald-50");
    expect(numPill).not.toHaveClass("bg-success/10", "bg-emerald-50");
    expect(upPill).toHaveClass("bg-success/10");

    // Add character to make 8+
    await user.type(passwordInput, "h");
    expect(charPill).toHaveClass("bg-success/10");
    
    // Add number
    await user.type(passwordInput, "1");
    expect(numPill).toHaveClass("bg-success/10");
  });

  it("shows 409 Conflict duplicate email error message from API", async () => {
    const user = userEvent.setup();
    const mockError = new Error("Email already registered");
    (mockError as any).status = 409;
    vi.mocked(api.post).mockRejectedValueOnce(mockError);

    render(<RegisterPage />);

    const nameInput = screen.getByLabelText(/full name/i);
    const emailInput = screen.getByLabelText(/work email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmPasswordInput = screen.getByLabelText(/^confirm password$/i);
    const submitBtn = screen.getByRole("button", { name: /create account/i });

    await user.type(nameInput, "Jane Doe");
    await user.type(emailInput, "existing@example.com");
    await user.type(passwordInput, "Password123");
    await user.type(confirmPasswordInput, "Password123");
    await user.click(submitBtn);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/auth/register", {
        name: "Jane Doe",
        email: "existing@example.com",
        password: "Password123",
      });
      expect(screen.getByText(/email already registered/i)).toBeInTheDocument();
    });
  });

  it("displays success screen on successful registration", async () => {
    const user = userEvent.setup();
    vi.mocked(api.post).mockResolvedValueOnce({ success: true });

    render(<RegisterPage />);

    const nameInput = screen.getByLabelText(/full name/i);
    const emailInput = screen.getByLabelText(/work email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmPasswordInput = screen.getByLabelText(/^confirm password$/i);
    const submitBtn = screen.getByRole("button", { name: /create account/i });

    await user.type(nameInput, "Jane Doe");
    await user.type(emailInput, "jane@example.com");
    await user.type(passwordInput, "Password123");
    await user.type(confirmPasswordInput, "Password123");
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /account created/i })).toBeInTheDocument();
      expect(screen.getByText(/verification link/i)).toBeInTheDocument();
      expect(screen.queryByRole("form")).not.toBeInTheDocument();
    });
  });
});
