import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ExportPage from "./page";
import { api } from "@/lib/api";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => "/export/",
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
    post: vi.fn(),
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

describe("Export Page Integration Tests (/export)", () => {
  let queryClient: QueryClient;

  const mockDocumentsData = {
    results: [
      {
        id: "doc-1",
        original_filename: "Invoice_Acme.pdf",
        file_type: "application/pdf",
        file_size: 1024 * 1024 * 1.5,
        status: "approved",
        created_at: "2026-05-20T10:00:00Z",
        extraction: {
          vendor_name: "Acme Corp.",
          currency: "USD",
          total_amount: 150.00,
          document_date: "2026-05-20",
          document_type: "invoice",
        },
      },
      {
        id: "doc-2",
        original_filename: "Vercel_Receipt.pdf",
        file_type: "application/pdf",
        file_size: 1024 * 1024 * 0.5,
        status: "approved",
        created_at: "2026-05-19T10:00:00Z",
        extraction: {
          vendor_name: "Vercel",
          currency: "USD",
          total_amount: 50.00,
          document_date: "2026-05-19",
          document_type: "receipt",
        },
      },
      {
        id: "doc-3",
        original_filename: "Slack_Agreement.pdf",
        file_type: "application/pdf",
        file_size: 1024 * 1024 * 0.8,
        status: "pending_review",
        created_at: "2026-05-18T10:00:00Z",
        extraction: null,
      },
    ],
    meta: {
      total: 3,
      page: 1,
      limit: 10,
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

    // Default mock implementation
    vi.mocked(api.get).mockImplementation((path: string) => {
      if (path.startsWith("/documents")) {
        return Promise.resolve(mockDocumentsData);
      }
      return Promise.reject(new Error("Not found"));
    });

    // Mock window.URL and fetch
    global.URL.createObjectURL = vi.fn().mockReturnValue("blob:mock-url");
    global.URL.revokeObjectURL = vi.fn();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["mock,csv,data"], { type: "text/csv" })),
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

  it("renders dual-column layout inside AppLayout", async () => {
    renderWithClient(<ExportPage />);

    expect(screen.getByText("Loading your workspace...")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Export Documents" })).toBeInTheDocument();
      expect(screen.getByText("Configure your export payload and format preferences.")).toBeInTheDocument();
      expect(screen.getByText("Export Format")).toBeInTheDocument();
      expect(screen.getByText("CSV Data Table")).toBeInTheDocument();
    });
  });

  it("renders segmented controls and toggles date selection and manual selection screens", async () => {
    const user = userEvent.setup();
    renderWithClient(<ExportPage />);

    await waitFor(() => {
      expect(screen.getByText("All Approved")).toBeInTheDocument();
    });

    // Click "By Date"
    const byDateBtn = screen.getByRole("button", { name: "By Date" });
    await user.click(byDateBtn);

    // Date range inputs should now be visible
    expect(screen.getByLabelText(/Start Date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/End Date/i)).toBeInTheDocument();

    // Click "Select Manually"
    const manualBtn = screen.getByRole("button", { name: "Select Manually" });
    await user.click(manualBtn);

    // List of approved documents should be visible
    expect(screen.getByText("Invoice_Acme.pdf")).toBeInTheDocument();
    expect(screen.getByText("Vercel_Receipt.pdf")).toBeInTheDocument();
    // Non-approved document doc-3 should NOT be listed in the manual selection table
    expect(screen.queryByText("Slack_Agreement.pdf")).not.toBeInTheDocument();
  });

  it("calculates manual selections correctly and updates selection summary totals", async () => {
    const user = userEvent.setup();
    renderWithClient(<ExportPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Select Manually" })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Select Manually" }));

    // Click Vercel Receipt checkbox (checkboxes should be available)
    const checkboxes = screen.getAllByRole("checkbox");
    // Wait for documents to render, there should be a check-all, 2 item checkboxes, and 1 preferences checkbox
    expect(checkboxes.length).toBe(4);

    // Unselect the second approved document (Vercel_Receipt.pdf, value: 50.00) to leave the first approved document selected
    await user.click(checkboxes[2]);

    // Check summary updates: Count should be 1, Total amount should be USD 150.00
    await waitFor(() => {
      expect(screen.getByTestId("summary-count").textContent).toContain("1");
      expect(screen.getByTestId("summary-total").textContent).toContain("Rp 2.400.000"); // 150 USD at fixed mock exchange rate or format
    });
  });

  it("enforces plan constraints on Excel and PDF formats for free users", async () => {
    const user = userEvent.setup();
    renderWithClient(<ExportPage />);

    await waitFor(() => {
      expect(screen.getByText("Excel Workbook")).toBeInTheDocument();
    });

    // Check that Pro lock badge is displayed for Free user
    expect(screen.getAllByText("Pro").length).toBeGreaterThanOrEqual(2);

    // Click Excel card
    const excelCard = screen.getByRole("button", { name: /Excel Workbook/i });
    await user.click(excelCard);

    // CSV should still be the active format since Excel is locked
    const csvCard = screen.getByRole("button", { name: /CSV Data Table/i });
    expect(csvCard).toHaveClass("border-blue-600");
  });

  it("unlocks Excel and PDF formats for pro users", async () => {
    mockAuth.user.plan = "pro";
    const user = userEvent.setup();
    renderWithClient(<ExportPage />);

    await waitFor(() => {
      expect(screen.getByText("Excel Workbook")).toBeInTheDocument();
    });

    // Click Excel card
    const excelCard = screen.getByRole("button", { name: /Excel Workbook/i });
    await user.click(excelCard);

    // Active format should now change to Excel
    await waitFor(() => {
      expect(excelCard).toHaveClass("border-blue-600");
      expect(screen.getByRole("button", { name: /CSV Data Table/i })).not.toHaveClass("border-blue-600");
    });
  });

  it("handles CSV export progressive download flow (Simulated progress to success)", async () => {
    const user = userEvent.setup();
    renderWithClient(<ExportPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Export 2 Documents as CSV/i })).toBeInTheDocument();
    });

    const exportBtn = screen.getByRole("button", { name: /Export 2 Documents as CSV/i });
    
    // Click export button
    await user.click(exportBtn);

    // Should transition to loading/processing progress state or success state quickly
    await waitFor(() => {
      expect(screen.getByText("Export Ready")).toBeInTheDocument();
      expect(screen.getByText(/doculens_export_/i)).toBeInTheDocument();
    }, { timeout: 3000 });

    // Click "Download again" / "Save"
    const saveBtn = screen.getByRole("button", { name: "Save" });
    await user.click(saveBtn);

    expect(global.URL.createObjectURL).toHaveBeenCalled();
  });
});

