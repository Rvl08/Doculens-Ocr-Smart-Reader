import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import SettingsPage from "./page";
import { api } from "@/lib/api";
import { ToastProvider } from "@/components/ui/Toast";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => "/settings/",
  useRouter: () => ({
    push: mockPush,
  }),
}));

// Mock useAuth hook with updates
let mockUser = {
  id: "user-123",
  name: "Sarah Jenkins",
  email: "sarah@example.com",
  plan: "free" as "free" | "pro" | "business",
  avatar_url: null as string | null,
};

let mockAuthLoading = false;
const mockUpdateUser = vi.fn();

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    isAuthenticated: true,
    isLoading: mockAuthLoading,
    user: mockUser,
    updateUser: mockUpdateUser,
  }),
}));

// Mock API client
vi.mock("@/lib/api", () => ({
  api: {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

// Setup helper for QueryClient wrapper
const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });

describe("Settings Page Integration Tests (/settings)", () => {
  let queryClient: QueryClient;

  const mockUsageData = {
    documents_processed: 4,
    storage_used_bytes: 1024 * 1024 * 1024 * 1.5, // 1.5 GB
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthLoading = false;
    queryClient = createTestQueryClient();
    mockUser = {
      id: "user-123",
      name: "Sarah Jenkins",
      email: "sarah@example.com",
      plan: "free" as const,
      avatar_url: null,
    };

    // Default mock implementation
    vi.mocked(api.get).mockImplementation((path: string) => {
      if (path.startsWith("/user/usage")) {
        return Promise.resolve(mockUsageData);
      }
      return Promise.reject(new Error("Not found"));
    });

    vi.mocked(api.put).mockImplementation((path: string, body: any) => {
      if (path.startsWith("/user/profile")) {
        return Promise.resolve({ success: true, data: { ...mockUser, name: body.name } });
      }
      return Promise.reject(new Error("Not found"));
    });
  });

  const renderWithClient = (ui: React.ReactElement) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          {ui}
        </ToastProvider>
      </QueryClientProvider>
    );
  };

  it("renders settings layout with sidebar menu and profile tab by default", async () => {
    mockAuthLoading = true;
    const { rerender } = renderWithClient(<SettingsPage />);

    expect(screen.getByText("Loading your workspace...")).toBeInTheDocument();

    mockAuthLoading = false;
    rerender(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <SettingsPage />
        </ToastProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Settings", level: 1 })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Profile" })).toBeInTheDocument();
      expect(screen.getByText("Update your personal information.")).toBeInTheDocument();
      expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    });
  });

  it("pre-fills profile settings form fields with user data", async () => {
    renderWithClient(<SettingsPage />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Full Name/i)).toHaveValue("Sarah Jenkins");
      expect(screen.getByLabelText(/Email Address/i)).toHaveValue("sarah@example.com");
      expect(screen.getByLabelText(/Email Address/i)).toBeDisabled();
    });
  });

  it("navigating tab items switches the settings pane canvas correctly", async () => {
    const user = userEvent.setup();
    renderWithClient(<SettingsPage />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Profile" })).toBeInTheDocument();
    });

    // Click "Billing & Plan" tab in settings sidebar
    const billingBtn = screen.getByRole("button", { name: /Billing & Plan/i });
    await user.click(billingBtn);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Billing & Plan" })).toBeInTheDocument();
      expect(screen.getByText("Manage your subscription and invoices.")).toBeInTheDocument();
    });

    // Click "Security" tab
    const securityBtn = screen.getByRole("button", { name: /Security/i });
    await user.click(securityBtn);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Security Settings" })).toBeInTheDocument();
      expect(screen.getByLabelText(/Current Password/i)).toBeInTheDocument();
    });

    // Click "Notifications" tab
    const notificationsBtn = screen.getByRole("button", { name: "Notifications", exact: true });
    await user.click(notificationsBtn);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Notifications" })).toBeInTheDocument();
      expect(screen.getByText("Choose what alerts and summaries you want to receive.")).toBeInTheDocument();
    });

    // Click "Danger Zone" tab
    const dangerBtn = screen.getByRole("button", { name: /Danger Zone/i });
    await user.click(dangerBtn);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Danger Zone" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Delete Account/i })).toBeInTheDocument();
    });
  });

  it("submitting a profile update calls the update API and updates AuthContext", async () => {
    const user = userEvent.setup();
    renderWithClient(<SettingsPage />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Full Name/i)).toHaveValue("Sarah Jenkins");
    });

    const nameInput = screen.getByLabelText(/Full Name/i);
    await user.clear(nameInput);
    await user.type(nameInput, "Sarah Jenkins O'Connor");

    const saveBtn = screen.getByRole("button", { name: /Save Changes/i });
    await user.click(saveBtn);

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith("/user/profile", {
        name: "Sarah Jenkins O'Connor",
      });
      expect(mockUpdateUser).toHaveBeenCalledWith({
        name: "Sarah Jenkins O'Connor",
      });
    });
  });

  it("displays active subscription tier and calculates usage details on the Billing tab", async () => {
    const user = userEvent.setup();
    renderWithClient(<SettingsPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Billing & Plan/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Billing & Plan/i }));

    await waitFor(() => {
      // Free plan assertions
      expect(screen.getByText("Free Plan")).toBeInTheDocument();
      // Usage calculations: Free limits: 5 docs, 5GB
      // Proccessed docs: 4 -> 80%
      // Storage used: 1.5GB / 5GB -> 30%
      expect(screen.getByText("4 / 5")).toBeInTheDocument();
      expect(screen.getByText("1.50 / 5.00 GB")).toBeInTheDocument();
    });
  });

  it("displays Pro upgrade CTAs for Free accounts", async () => {
    const user = userEvent.setup();
    renderWithClient(<SettingsPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Billing & Plan/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Billing & Plan/i }));

    await waitFor(() => {
      expect(screen.getByText("Upgrade to Pro")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Upgrade to Pro" })).toBeInTheDocument();
    });
  });

  it("validates password strength and allows Two-Factor Authentication configuration on Security tab", async () => {
    const user = userEvent.setup();
    renderWithClient(<SettingsPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Security/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Security/i }));

    await waitFor(() => {
      expect(screen.getByLabelText("New Password")).toBeInTheDocument();
      expect(screen.getByLabelText(/Two-Factor Authentication/i)).toBeInTheDocument();
    });

    // Enter a password to test the strength meter
    const newPasswordInput = screen.getByLabelText("New Password");
    await user.type(newPasswordInput, "abcd");
    expect(screen.getByText(/Password Strength/i)).toBeInTheDocument();
    expect(screen.getByText("Weak")).toBeInTheDocument();

    await user.type(newPasswordInput, "1234");
    expect(screen.getByText("Medium")).toBeInTheDocument();

    await user.type(newPasswordInput, "EFgh!");
    expect(screen.getByText("Strong")).toBeInTheDocument();
  });

  it("opens Delete Account verification dialog modal on Danger Zone tab", async () => {
    const user = userEvent.setup();
    renderWithClient(<SettingsPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Danger Zone/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Danger Zone/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Delete Account/i })).toBeInTheDocument();
    });

    const deleteBtn = screen.getByRole("button", { name: /Delete Account/i });
    await user.click(deleteBtn);

    // Dialog should open
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Delete Account Permanently", level: 2 })).toBeInTheDocument();
      expect(screen.getByText(/Are you absolutely sure you want to delete your Doculens account/i)).toBeInTheDocument();
    });
  });
});
