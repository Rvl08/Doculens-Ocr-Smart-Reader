import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent, within, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import DocumentReviewPage from "./page";
import { api } from "@/lib/api";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => "/documents/doc-123/",
  useRouter: () => ({
    push: mockPush,
  }),
  useParams: () => ({
    id: "doc-123",
  }),
  useSearchParams: () => new URLSearchParams(),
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

// Mock Toast Provider and Hook
const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
};

vi.mock("@/components/ui/Toast", () => ({
  useToast: () => mockToast,
  ToastProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock standard API client methods
vi.mock("@/lib/api", () => ({
  api: {
    get: vi.fn(),
    put: vi.fn(),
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

describe("Document Review Page (/documents/:id)", () => {
  let queryClient: QueryClient;

  const mockDocumentData = {
    id: "doc-123",
    user_id: "user-123",
    original_filename: "invoice_PT_Sumber_2026.pdf",
    file_type: "application/pdf",
    file_size: 1024 * 500,
    r2_key: "user-123/doc-123/original.pdf",
    status: "pending_review",
    created_at: "2026-05-20T10:00:00Z",
  };

  const mockExtractionData = {
    id: "ext-123",
    document_id: "doc-123",
    vendor_name: "PT Sumber Sejahtera Abadi",
    vendor_name_confidence: 0.72,
    document_date: "2026-10-12",
    document_date_confidence: 0.98,
    document_type: "invoice",
    document_type_confidence: 0.95,
    document_number: "INV/2026/089",
    document_number_confidence: 0.85,
    currency: "IDR",
    currency_confidence: 0.99,
    subtotal: 14500000,
    subtotal_confidence: 0.90,
    tax_amount: 1595000,
    tax_amount_confidence: 0.92,
    total_amount: 16095000,
    total_amount_confidence: 0.43,
    payment_method: "bank_transfer",
    payment_method_confidence: 0.80,
    notes: "AI Notes",
    language_detected: "id",
    low_confidence_areas_json: JSON.stringify([
      { fieldName: "total_amount", confidence: 0.43, reason: "Image blur detected. Please verify.", page: 1, x: 410, y: 700, width: 140, height: 32 },
      { fieldName: "vendor_name", confidence: 0.72, reason: "Partial match on vendor registry.", page: 1, x: 50, y: 340, width: 280, height: 32 }
    ]),
    is_manually_reviewed: 0,
    line_items: [
      {
        id: "li-1",
        extraction_id: "ext-123",
        name: "Server Maintenance Q3",
        description: "",
        quantity: 1,
        unit: "",
        unit_price: 8500000,
        total: 8500000,
        confidence: 0.95,
        sort_order: 0,
      },
      {
        id: "li-2",
        extraction_id: "ext-123",
        name: "Cloud Storage Overage",
        description: "",
        quantity: 3,
        unit: "",
        unit_price: 2000000,
        total: 6000000,
        confidence: 0.92,
        sort_order: 1,
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = createTestQueryClient();

    // Default mock API implementations
    vi.mocked(api.get).mockImplementation((path: string) => {
      if (path === "/documents/doc-123") {
        return Promise.resolve(mockDocumentData);
      }
      if (path === "/documents/doc-123/extraction") {
        return Promise.resolve(mockExtractionData);
      }
      return Promise.reject(new Error(`Not found: ${path}`));
    });

    vi.mocked(api.put).mockResolvedValue(mockExtractionData);
    vi.mocked(api.post).mockResolvedValue({ status: "approved" });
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

  it("renders custom split layout structure, back navigation, filename and initial inputs", async () => {
    renderWithClient(<DocumentReviewPage />);

    await waitFor(() => {
      expect(screen.getByText("invoice_PT_Sumber_2026.pdf")).toBeInTheDocument();
      expect(screen.getByText("Back to Documents")).toBeInTheDocument();
      expect(screen.getByText("3 fields need your attention")).toBeInTheDocument();
    });

    // Verify fields populated
    const vendorInput = screen.getByLabelText(/Vendor Name/i) as HTMLInputElement;
    expect(vendorInput.value).toBe("PT Sumber Sejahtera Abadi");

    const dateInput = screen.getByLabelText(/Invoice Date/i) as HTMLInputElement;
    expect(dateInput.value).toBe("2026-10-12");

    const subtotalInput = screen.getByLabelText(/Subtotal/i) as HTMLInputElement;
    expect(subtotalInput.value).toBe("14500000");

    const taxInput = screen.getByLabelText(/Tax/i) as HTMLInputElement;
    expect(taxInput.value).toBe("1595000");

    const totalInput = screen.getByLabelText(/Total Amount/i) as HTMLInputElement;
    expect(totalInput.value).toBe("16095000");
  });

  it("handles confidence highlights correctly based on confidence level thresholds", async () => {
    renderWithClient(<DocumentReviewPage />);

    await waitFor(() => {
      // Total amount has 43% confidence (low, < 0.5)
      expect(screen.getByText("43%")).toBeInTheDocument();
      // Vendor has 72% confidence (medium, 0.5 - 0.8)
      expect(screen.getByText("72%")).toBeInTheDocument();
      // Date has 98% confidence (high, > 0.8)
      expect(screen.getByText("98%")).toBeInTheDocument();
    });
  });

  it("adds a line item and updates the auto-sum calculations on form value change", async () => {
    const user = userEvent.setup();
    renderWithClient(<DocumentReviewPage />);

    await waitFor(() => {
      expect(screen.getByText("Server Maintenance Q3")).toBeInTheDocument();
    });

    // Check items auto-sum initially (8,500,000 + 6,000,000 = 14,500,000)
    expect(screen.getByText("14,500,000")).toBeInTheDocument();

    // Click "Add Item" button
    const addButton = screen.getByRole("button", { name: /Add Item/i });
    await user.click(addButton);

    // Verify a new blank row was appended
    const rows = screen.getAllByTestId("line-item-row");
    expect(rows.length).toBe(3);

    // Populate the newly added row fields
    const newRowInputs = rows[2].querySelectorAll("input");
    // textbox 0: name, textbox 1: quantity, textbox 2: price
    fireEvent.change(newRowInputs[0], { target: { value: "Consulting Fee" } });
    fireEvent.change(newRowInputs[1], { target: { value: "2" } });
    fireEvent.change(newRowInputs[2], { target: { value: "500000" } });

    // The auto-sum should reflect the additions: 14,500,000 + (2 * 500,000) = 15,500,000
    await waitFor(() => {
      expect(screen.getByText("15,500,000")).toBeInTheDocument();
    });
  });

  it("deletes a line item and updates the auto-sum correctly", async () => {
    const user = userEvent.setup();
    renderWithClient(<DocumentReviewPage />);

    await waitFor(() => {
      expect(screen.getByText("Server Maintenance Q3")).toBeInTheDocument();
    });

    const rows = screen.getAllByTestId("line-item-row");
    expect(rows.length).toBe(2);

    // Click delete on the second item ("Cloud Storage Overage", total = 6,000,000)
    const deleteButtons = screen.getAllByTestId("delete-item-button");
    await user.click(deleteButtons[1]);

    // Verify row is removed
    await waitFor(() => {
      expect(screen.getAllByTestId("line-item-row").length).toBe(1);
    });

    // Verify auto-sum decreases to 8,500,000
    expect(screen.getByText("8,500,000")).toBeInTheDocument();
  });

  it("displays warnings if the line-item sum does not match the subtotal", async () => {
    const user = userEvent.setup();
    renderWithClient(<DocumentReviewPage />);

    await waitFor(() => {
      expect(screen.getByText("Server Maintenance Q3")).toBeInTheDocument();
    });

    // Mismatch condition: change quantity of first item from 1 to 2
    const firstRowInputs = screen.getAllByTestId("line-item-row")[0].querySelectorAll("input");
    fireEvent.change(firstRowInputs[1], { target: { value: "2" } }); // Total sum becomes 17,000,000 + 6,000,000 = 23,000,000

    await waitFor(() => {
      expect(screen.getByText("Sum of line items does not match subtotal.")).toBeInTheDocument();
    });
  });

  it("reverts edits to baseline AI values on 'Reset to AI result' button click", async () => {
    const user = userEvent.setup();
    renderWithClient(<DocumentReviewPage />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Vendor Name/i)).toBeInTheDocument();
    });

    const vendorInput = screen.getByLabelText(/Vendor Name/i) as HTMLInputElement;
    await user.clear(vendorInput);
    await user.type(vendorInput, "PT Modifikasi Manual");
    expect(vendorInput.value).toBe("PT Modifikasi Manual");

    // Click Reset
    const resetButton = screen.getByRole("button", { name: /Reset to AI result/i });
    await user.click(resetButton);

    // Verify reverted
    await waitFor(() => {
      expect(vendorInput.value).toBe("PT Sumber Sejahtera Abadi");
    });
  });

  it("manages dirty forms and schedules auto-saving every 30 seconds", async () => {
    const user = userEvent.setup({ delay: null });
    renderWithClient(<DocumentReviewPage />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Vendor Name/i)).toBeInTheDocument();
    });

    vi.useFakeTimers();

    // Make form dirty
    const vendorInput = screen.getByLabelText(/Vendor Name/i) as HTMLInputElement;
    fireEvent.change(vendorInput, { target: { value: "PT Unsaved Draft" } });

    // Move timers forward by 30 seconds (30000ms)
    act(() => {
      vi.advanceTimersByTime(30000);
    });

    vi.useRealTimers();

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith("/documents/doc-123/extraction", expect.objectContaining({
        vendor_name: "PT Unsaved Draft",
      }));
    });
  });

  it("calls approval endpoint and redirects to /documents on 'Approve document' click", async () => {
    const user = userEvent.setup();
    renderWithClient(<DocumentReviewPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Approve document/i })).toBeInTheDocument();
    });

    const approveButton = screen.getByRole("button", { name: /Approve document/i });
    await user.click(approveButton);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/documents/doc-123/approve");
      expect(mockPush).toHaveBeenCalledWith("/documents/");
    });
  });
});
