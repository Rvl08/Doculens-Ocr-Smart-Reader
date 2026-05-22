import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import UploadPage from "./page";
import { useUpload } from "@/hooks/useUpload";
import { api } from "@/lib/api";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => "/documents/upload/",
  useRouter: () => ({
    push: mockPush,
  }),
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
    post: vi.fn(),
  },
}));

// Mock useUpload hook
vi.mock("@/hooks/useUpload", () => ({
  useUpload: vi.fn(),
}));

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });

describe("Upload Documents Page (/documents/upload)", () => {
  let queryClient: QueryClient;
  let mockUseUpload: any;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = createTestQueryClient();

    // Default mock implementation for useUpload
    mockUseUpload = {
      files: [],
      addFiles: vi.fn(),
      removeFile: vi.fn(),
      retryFile: vi.fn(),
      uploadAll: vi.fn(),
      resetQueue: vi.fn(),
      isUploading: false,
      isSuccess: false,
    };
    vi.mocked(useUpload).mockReturnValue(mockUseUpload);

    // Default mock for user usage API
    vi.mocked(api.get).mockImplementation((path) => {
      if (path === "/user/usage") {
        return Promise.resolve({
          documents_used: 8,
          documents_limit: 10,
          period: "2026-05",
          plan: "free",
        });
      }
      return Promise.reject(new Error("Unknown GET endpoint"));
    });
  });

  const renderPage = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <UploadPage />
      </QueryClientProvider>
    );

  it("should render Step 1 (Select Files) layout with Steppers, DropZone, and Quota Warn banner", async () => {
    renderPage();

    // Stepper checks
    expect(screen.getByText("Select Files")).toBeInTheDocument();
    expect(screen.getByText("Processing")).toBeInTheDocument();
    expect(screen.getByText("Review")).toBeInTheDocument();

    // Page title and desc
    expect(screen.getByRole("heading", { name: "Upload Documents" })).toBeInTheDocument();
    
    // Quota warning checks (limit 10 - used 8 = 2 remaining)
    await waitFor(() => {
      expect(
        screen.getByText(/You have 2 uploads remaining this month on your Free plan/i)
      ).toBeInTheDocument();
    });

    // Dropzone component should be in screen
    expect(screen.getByText("Drop your documents here")).toBeInTheDocument();

    // Upload & Process button should be disabled since there are no files selected
    const actionBtn = screen.getByRole("button", { name: /Upload & Process/i });
    expect(actionBtn).toBeDisabled();
  });

  it("should enable 'Upload & Process' button when files are in the queue in Step 1", () => {
    // Inject 1 file into queue
    mockUseUpload.files = [
      {
        id: "file-id-1",
        file: new File(["data"], "test.pdf", { type: "application/pdf" }),
        progress: 0,
        status: "idle",
      },
    ];
    vi.mocked(useUpload).mockReturnValue(mockUseUpload);

    renderPage();

    const actionBtn = screen.getByRole("button", { name: /Upload & Process/i });
    expect(actionBtn).not.toBeDisabled();

    // Clicking it triggers uploadAll
    fireEvent.click(actionBtn);
    expect(mockUseUpload.uploadAll).toHaveBeenCalledTimes(1);
  });

  it("should render Step 2 (Processing) showing file progress shimmers and animated status description", () => {
    // Set up active uploading hook state
    mockUseUpload.isUploading = true;
    mockUseUpload.files = [
      {
        id: "file-id-1",
        file: new File(["data"], "Invoice_Acme.pdf", { type: "application/pdf" }),
        progress: 45,
        status: "uploading",
      },
      {
        id: "file-id-2",
        file: new File(["data"], "Receipt_Vercel.png", { type: "image/png" }),
        progress: 90,
        status: "confirming",
      },
    ];
    vi.mocked(useUpload).mockReturnValue(mockUseUpload);

    renderPage();

    // Check Step 2 headers
    expect(screen.getByText("Analyzing Documents")).toBeInTheDocument();
    expect(screen.getByText(/AI is reading your documents/i)).toBeInTheDocument();

    // Check individual file cards
    expect(screen.getByText("Invoice_Acme.pdf")).toBeInTheDocument();
    expect(screen.getByText("45%")).toBeInTheDocument();
    expect(screen.getByText("Uploading...")).toBeInTheDocument();

    expect(screen.getByText("Receipt_Vercel.png")).toBeInTheDocument();
    expect(screen.getByText("90%")).toBeInTheDocument();
    expect(screen.getByText("Confirming...")).toBeInTheDocument();
  });

  it("should render Step 3 (Review/All done!) showing completed results and CTA buttons", () => {
    // Set up success hook state
    mockUseUpload.isSuccess = true;
    mockUseUpload.files = [
      {
        id: "file-id-1",
        file: new File(["data"], "Invoice_Acme.pdf", { type: "application/pdf" }),
        progress: 100,
        status: "done",
      },
      {
        id: "file-id-2",
        file: new File(["data"], "Receipt_Vercel.png", { type: "image/png" }),
        progress: 100,
        status: "done",
      },
    ];
    vi.mocked(useUpload).mockReturnValue(mockUseUpload);

    renderPage();

    // Check headers
    expect(screen.getByText("All done!")).toBeInTheDocument();
    expect(screen.getByText("Processed Files (2)")).toBeInTheDocument();

    // Check individual results
    expect(screen.getByText("Invoice_Acme.pdf")).toBeInTheDocument();
    expect(screen.getByText("Receipt_Vercel.png")).toBeInTheDocument();
    expect(screen.getAllByText("Extracted")).toHaveLength(2);

    // Check buttons
    const uploadMoreBtn = screen.getByRole("button", { name: /Upload more/i });
    expect(uploadMoreBtn).toBeInTheDocument();

    const reviewBtn = screen.getByRole("button", { name: /Review Documents/i });
    expect(reviewBtn).toBeInTheDocument();

    // Clicks "Upload more" resets queue
    fireEvent.click(uploadMoreBtn);
    expect(mockUseUpload.resetQueue).toHaveBeenCalledTimes(1);

    // Clicks "Review Documents" redirects to list
    fireEvent.click(reviewBtn);
    expect(mockPush).toHaveBeenCalledWith("/documents/");
  });
});
