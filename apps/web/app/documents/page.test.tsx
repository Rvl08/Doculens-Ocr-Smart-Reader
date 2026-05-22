import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, within, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import DocumentsPage from "./page";
import { api } from "@/lib/api";

// Mock next/navigation
const mockPush = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  usePathname: () => "/documents/",
  useRouter: () => ({
    push: mockPush,
  }),
  useSearchParams: () => mockSearchParams,
}));

// Mock useAuth context hook
const mockAuth = {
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

describe("Documents Page (/documents)", () => {
  let queryClient: QueryClient;

  const mockDocumentsResponse = {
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
          document_type: "invoice",
        },
      },
      {
        id: "doc-2",
        original_filename: "Vercel_Receipt.pdf",
        file_type: "image/png",
        file_size: 1024 * 1024 * 0.5, // 0.5 MB
        status: "pending_review",
        created_at: "2026-05-19T10:00:00Z",
        extraction: {
          vendor_name: "Vercel",
          currency: "USD",
          total_amount: 120.50,
          document_type: "receipt",
        },
      },
    ],
    meta: {
      total: 2,
      page: 1,
      limit: 20,
      total_pages: 1,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = createTestQueryClient();
    mockSearchParams = new URLSearchParams();
    localStorage.clear();

    // Default API mock implementation
    vi.mocked(api.get).mockImplementation((path: string) => {
      if (path.startsWith("/documents")) {
        return Promise.resolve(mockDocumentsResponse);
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

  it("renders loader skeletons during initial data fetch", () => {
    // Delay API resolve to observe skeleton state
    let resolvePromise: (value: any) => void;
    const pendingPromise = new Promise((resolve) => {
      resolvePromise = resolve;
    });
    vi.mocked(api.get).mockImplementationOnce(() => pendingPromise);

    renderWithClient(<DocumentsPage />);

    expect(screen.getByTestId("documents-loading")).toBeInTheDocument();
    // Resolve so query doesn't hang in background
    act(() => {
      resolvePromise!(mockDocumentsResponse);
    });
  });

  it("renders documents layout, headers, toolbar, and lists", async () => {
    renderWithClient(<DocumentsPage />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Documents", level: 2 })).toBeInTheDocument();
      expect(screen.getByText("2 documents total")).toBeInTheDocument();
      expect(screen.getByPlaceholderText("Search by name, vendor, or amount...")).toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: /Upload Documents/i }).length).toBeGreaterThan(0);
    });

    // Check list view renders correct row columns
    await waitFor(() => {
      expect(screen.getByText("Invoice_Acme.pdf")).toBeInTheDocument();
      expect(screen.getByText("Acme Corp.")).toBeInTheDocument();
      expect(screen.getByText("$450.00")).toBeInTheDocument();

      expect(screen.getByText("Vercel_Receipt.pdf")).toBeInTheDocument();
      expect(screen.getByText("Vercel")).toBeInTheDocument();
      expect(screen.getByText("$120.50")).toBeInTheDocument();
    });
  });

  it("handles debounce search correctly (300ms)", async () => {
    renderWithClient(<DocumentsPage />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText("Search by name, vendor, or amount...")).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText("Search by name, vendor, or amount...");
    fireEvent.change(searchInput, { target: { value: "Acme" } });

    // Immediately after typing, API should NOT have been called with the search term yet
    expect(api.get).not.toHaveBeenCalledWith(expect.stringContaining("search=Acme"));

    // Wait for the 300ms debounce window + safety buffer
    await new Promise((resolve) => setTimeout(resolve, 350));

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(expect.stringContaining("search=Acme"));
    });
  });

  it("renders custom empty state when document count is 0", async () => {
    vi.mocked(api.get).mockResolvedValue({
      results: [],
      meta: { total: 0, page: 1, limit: 20, total_pages: 0 },
    });

    renderWithClient(<DocumentsPage />);

    await waitFor(() => {
      expect(screen.getByText("No results found")).toBeInTheDocument();
      expect(screen.getByText("Try adjusting your search or filter options to find what you are looking for.")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Clear search & filters" })).toBeInTheDocument();
    });
  });

  it("toggles list vs grid view and persists to localStorage", async () => {
    const user = userEvent.setup();
    renderWithClient(<DocumentsPage />);

    await waitFor(() => {
      expect(screen.getByText("Invoice_Acme.pdf")).toBeInTheDocument();
    });

    // Default view should be list table
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(localStorage.getItem("doculens_view_preference")).toBeNull();

    // Toggle to grid view
    const gridToggleButton = screen.getByTestId("view-grid-toggle");
    await user.click(gridToggleButton);

    // Verify grid elements are rendered and table is gone
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByTestId("documents-grid")).toBeInTheDocument();
    expect(localStorage.getItem("doculens_view_preference")).toBe("grid");

    // Toggle back to list view
    const listToggleButton = screen.getByTestId("view-list-toggle");
    await user.click(listToggleButton);

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(localStorage.getItem("doculens_view_preference")).toBe("list");
  });

  it("shows bulk action floating bar when checkboxes are selected", async () => {
    const user = userEvent.setup();
    renderWithClient(<DocumentsPage />);

    await waitFor(() => {
      expect(screen.getByText("Invoice_Acme.pdf")).toBeInTheDocument();
    });

    // Floating bar should not be visible initially
    expect(screen.queryByTestId("bulk-actions-bar")).toBeNull();

    // Select first document checkbox
    const checkboxes = screen.getAllByRole("checkbox");
    // Checkbox 0 is header checkbox, 1 is doc-1, 2 is doc-2
    await user.click(checkboxes[1]);

    // Floating action bar should now slide up and show count
    await waitFor(() => {
      const bar = screen.getByTestId("bulk-actions-bar");
      expect(within(bar).getByText("1 selected")).toBeInTheDocument();
    });

    // Select second document
    await user.click(checkboxes[2]);
    await waitFor(() => {
      const bar = screen.getByTestId("bulk-actions-bar");
      expect(within(bar).getByText("2 selected")).toBeInTheDocument();
    });

    // Click header select-all checkbox to deselect all
    await user.click(checkboxes[0]);
    await waitFor(() => {
      expect(screen.queryByTestId("bulk-actions-bar")).toBeNull();
    });
  });

  it("handles pagination clicks correctly", async () => {
    const user = userEvent.setup();
    const paginatedResponse = {
      results: mockDocumentsResponse.results,
      meta: {
        total: 45,
        page: 1,
        limit: 20,
        total_pages: 3,
      },
    };
    vi.mocked(api.get).mockResolvedValue(paginatedResponse);

    renderWithClient(<DocumentsPage />);

    await waitFor(() => {
      expect(screen.getByText("Showing 1–20 of 45 documents")).toBeInTheDocument();
    });

    const nextButton = screen.getByRole("button", { name: "Next page" });
    await user.click(nextButton);

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(expect.stringContaining("page=2"));
    });
  });

  it("synchronizes filter state with URL query parameters", async () => {
    // Set mock query params
    mockSearchParams = new URLSearchParams("status=approved&search=contract&page=2");

    renderWithClient(<DocumentsPage />);

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(
        expect.stringContaining("status=approved")
      );
      expect(api.get).toHaveBeenCalledWith(
        expect.stringContaining("search=contract")
      );
      expect(api.get).toHaveBeenCalledWith(
        expect.stringContaining("page=2")
      );
    });
  });
});

// Helper for wrapping standard act calls
function act(callback: () => void) {
  React.startTransition(() => {
    callback();
  });
}
