import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, act, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import DashboardPage from "./page";
import { api } from "@/lib/api";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/",
  useRouter: () => ({
    push: mockPush,
  }),
}));

// Mock useAuth context hook with dynamic states
let mockAuth = {
  isAuthenticated: true,
  isLoading: false,
  user: {
    id: "user-123",
    name: "Sarah Jenkins",
    email: "sarah@example.com",
    plan: "free" as const,
  },
};

vi.mock("@/lib/auth", () => ({
  useAuth: () => mockAuth,
}));

// Mock the API client
vi.mock("@/lib/api", () => ({
  api: {
    get: vi.fn(),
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

describe("Dashboard Page (/dashboard)", () => {
  let queryClient: QueryClient;

  const mockUsageData = {
    documents_used: 3,
    documents_limit: 10,
    period: "2026-05",
    plan: "free",
  };

  const mockDocumentsData = {
    results: [
      {
        id: "doc-1",
        original_filename: "Invoice_Acme.pdf",
        file_type: "application/pdf",
        file_size: 1024 * 1024 * 2.1, // 2.1 MB
        status: "approved",
        created_at: "2026-05-20T10:00:00Z",
        extraction: {
          vendor_name: "Acme Corp.",
          currency: "USD",
          total_amount: 450.00,
        },
      },
      {
        id: "doc-2",
        original_filename: "Vercel_Receipt.pdf",
        file_type: "application/pdf",
        file_size: 1024 * 1024 * 1.5, // 1.5 MB
        status: "pending_review",
        created_at: "2026-05-19T10:00:00Z",
        extraction: {
          vendor_name: "Vercel",
          currency: "USD",
          total_amount: 1200.50,
        },
      },
      {
        id: "doc-3",
        original_filename: "Slack_Agreement.pdf",
        file_type: "application/pdf",
        file_size: 1024 * 1024 * 0.8, // 0.8 MB
        status: "processing",
        created_at: "2026-05-18T10:00:00Z",
        extraction: null,
      },
    ],
    meta: {
      total: 3,
      page: 1,
      limit: 5,
      total_pages: 1,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = createTestQueryClient();
    mockAuth = {
      isAuthenticated: true,
      isLoading: false,
      user: {
        id: "user-123",
        name: "Sarah Jenkins",
        email: "sarah@example.com",
        plan: "free" as const,
      },
    };

    // Default mock implementation of endpoints
    vi.mocked(api.get).mockImplementation((path: string) => {
      if (path === "/user/usage") {
        return Promise.resolve(mockUsageData);
      }
      if (path.startsWith("/documents")) {
        return Promise.resolve(mockDocumentsData);
      }
      return Promise.reject(new Error("Not found"));
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const renderWithClient = (ui: React.ReactElement) => {
    return render(
      <QueryClientProvider client={queryClient}>
        {ui}
      </QueryClientProvider>
    );
  };

  it("renders AppLayout title and basic dashboard layout", async () => {
    renderWithClient(<DashboardPage />);

    expect(screen.getByText("Loading your workspace...")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
      expect(screen.getByText("Overview of your document processing and AI insights.")).toBeInTheDocument();
      expect(screen.getByText("Good morning, Sarah 👋")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /New Analysis/i })).toBeInTheDocument();
    });
  });

  it("renders statistics cards with correct initial counts and progress limits", async () => {
    renderWithClient(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Total Documents")).toBeInTheDocument();
      expect(screen.getByText("Pending Review")).toBeInTheDocument();
      expect(screen.getByText("Approved")).toBeInTheDocument();
      expect(screen.getByText("Storage Used")).toBeInTheDocument();
    });

    // Wait for the count-up animation to complete and values to match
    await waitFor(() => {
      expect(screen.getByTestId("total-documents-value").textContent).toBe("3");
      expect(screen.getByTestId("pending-review-value").textContent).toBe("1");
      expect(screen.getByTestId("approved-value").textContent).toBe("1");
      expect(screen.getByTestId("storage-used-value").textContent).toBe("4.4 / 5000 MB");
    }, { timeout: 2000 });
  });

  it("calculates plan storage limits correctly for different subscriptions", async () => {
    // Pro Plan Test
    mockAuth.user.plan = "pro";
    const customUsageData = {
      documents_used: 3,
      documents_limit: 200,
      period: "2026-05",
      plan: "pro",
    };
    vi.mocked(api.get).mockImplementation((path: string) => {
      if (path === "/user/usage") {
        return Promise.resolve(customUsageData);
      }
      if (path.startsWith("/documents")) {
        return Promise.resolve(mockDocumentsData);
      }
      return Promise.reject(new Error("Not Found"));
    });

    renderWithClient(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("4.4 / 20000 MB")).toBeInTheDocument(); // Pro limit = 20 GB (20,000 MB)
    });
  });

  it("renders a list of recent documents in the table", async () => {
    renderWithClient(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Recent Documents")).toBeInTheDocument();
      expect(screen.getByText("Invoice_Acme.pdf")).toBeInTheDocument();
      expect(screen.getByText("Vercel_Receipt.pdf")).toBeInTheDocument();
      expect(screen.getByText("Acme Corp.")).toBeInTheDocument();
      expect(screen.getByText("Vercel")).toBeInTheDocument();
      
      const table = screen.getByRole("table");
      expect(within(table).getByText("Approved")).toBeInTheDocument();
      expect(within(table).getByText("Pending Review")).toBeInTheDocument();
    });
  });

  it("displays hover actions and trigger delete correctly", async () => {
    const user = userEvent.setup();
    vi.mocked(api.delete).mockResolvedValue({ message: "Document deleted" });
    renderWithClient(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Invoice_Acme.pdf")).toBeInTheDocument();
    });

    // The action buttons View, Download, and Delete should be in the DOM
    const deleteButtons = screen.getAllByRole("button", { name: "Delete" });
    expect(deleteButtons.length).toBe(3); // One for each item row

    // Simulate clicking delete
    await user.click(deleteButtons[0]);

    // Check delete request is invoked
    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith("/documents/doc-1");
    });
  });

  it("renders empty state when there are no documents", async () => {
    // Override documents to return empty array
    vi.mocked(api.get).mockImplementation((path: string) => {
      if (path === "/user/usage") {
        return Promise.resolve({
          documents_used: 0,
          documents_limit: 10,
          period: "2026-05",
          plan: "free",
        });
      }
      if (path.startsWith("/documents")) {
        return Promise.resolve({
          results: [],
          meta: { total: 0, page: 1, limit: 5, total_pages: 0 },
        });
      }
      return Promise.reject(new Error("Not found"));
    });

    renderWithClient(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("No documents yet")).toBeInTheDocument();
      expect(screen.getByText("Upload your first document to start extracting data with precision AI.")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /^Upload Document$/i })).toBeInTheDocument();
    });
  });

  it("renders background processing queue with proper loader and polling", async () => {
    renderWithClient(<DashboardPage />);

    await waitFor(() => {
      const queue = screen.getByTestId("processing-queue");
      expect(within(queue).getByText("Slack_Agreement.pdf")).toBeInTheDocument();
      expect(within(queue).getByText("Active")).toBeInTheDocument();
    });
  });
});
