import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginPage from "./page";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

// Mock useAuth
const mockLoginFn = vi.fn();
vi.mock("@/lib/auth", () => ({
  useAuth: vi.fn(() => ({
    login: mockLoginFn,
    user: null,
    isAuthenticated: false,
    isLoading: false,
  })),
}));

// Mock the API client
vi.mock("@/lib/api", () => ({
  api: {
    post: vi.fn(),
  },
}));

describe("Login Page (/auth/login/page.tsx)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the login form elements", () => {
    render(<LoginPage />);
    
    expect(screen.getByRole("heading", { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByText(/don['’]t have an account\?/i)).toBeInTheDocument();
  });

  it("shows validation errors on empty form submission", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);
    
    const submitBtn = screen.getByRole("button", { name: /sign in/i });
    await user.click(submitBtn);
    
    await waitFor(() => {
      expect(screen.getByText(/invalid email address/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });
  });

  it("shows error for invalid email format", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);
    
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const submitBtn = screen.getByRole("button", { name: /sign in/i });
    
    await user.type(emailInput, "not-an-email");
    await user.type(passwordInput, "password123");
    await user.click(submitBtn);
    
    await waitFor(() => {
      expect(screen.getByText(/invalid email address/i)).toBeInTheDocument();
    });
  });

  it("calls login() and redirects to dashboard on successful API login", async () => {
    const user = userEvent.setup();
    const mockUser = { id: "u-1", email: "test@example.com", name: "John Doe", plan: "pro" as const };
    const mockResponse = { token: "fake-jwt", user: mockUser };
    
    vi.mocked(api.post).mockResolvedValueOnce(mockResponse);
    
    render(<LoginPage />);
    
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const submitBtn = screen.getByRole("button", { name: /sign in/i });
    
    await user.type(emailInput, "test@example.com");
    await user.type(passwordInput, "password123");
    await user.click(submitBtn);
    
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/auth/login", {
        email: "test@example.com",
        password: "password123",
      });
      expect(mockLoginFn).toHaveBeenCalledWith("fake-jwt", mockUser);
      expect(mockPush).toHaveBeenCalledWith("/dashboard/");
    });
  });

  it("shows inline error banner on API 401 or failure", async () => {
    const user = userEvent.setup();
    vi.mocked(api.post).mockRejectedValueOnce(new Error("Invalid email or password"));
    
    render(<LoginPage />);
    
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const submitBtn = screen.getByRole("button", { name: /sign in/i });
    
    await user.type(emailInput, "test@example.com");
    await user.type(passwordInput, "wrongpassword");
    await user.click(submitBtn);
    
    await waitFor(() => {
      expect(screen.getByText(/invalid email or password/i)).toBeInTheDocument();
    });
  });

  it("shows loading state on submit button during API call", async () => {
    const user = userEvent.setup();
    let resolveApi: any;
    const apiPromise = new Promise((resolve) => {
      resolveApi = resolve;
    });
    
    vi.mocked(api.post).mockImplementationOnce(() => apiPromise);
    
    render(<LoginPage />);
    
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const submitBtn = screen.getByRole("button", { name: /sign in/i });
    
    await user.type(emailInput, "test@example.com");
    await user.type(passwordInput, "password123");
    await user.click(submitBtn);
    
    // Check if the button shows loading state (e.g. gets disabled or shows loader)
    expect(submitBtn).toBeDisabled();
    
    resolveApi({ token: "fake", user: { id: "1" } });
  });
});
