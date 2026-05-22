"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  Grid,
  List as ListIcon,
  Filter,
  Plus,
  ChevronLeft,
  ChevronRight,
  Download,
  Trash2,
  Eye,
  FileText,
  Clock,
  CheckCircle,
  AlertTriangle,
  FolderOpen,
  X,
  ArrowUpDown,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";

type ViewPreference = "list" | "grid";

function DocumentsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  // Read URL parameters for initialization
  const initialPage = parseInt(searchParams.get("page") || "1", 10);
  const initialStatus = searchParams.get("status") || "all";
  const initialSearch = searchParams.get("search") || "";
  const initialType = searchParams.get("type") || "all";

  // Filter and Layout States
  const [viewPreference, setViewPreference] = useState<ViewPreference>("list");
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState<string>(initialSearch);
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);
  const [typeFilter, setTypeFilter] = useState<string>(initialType);
  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [itemsPerPage, setItemsPerPage] = useState<number>(20);
  const [sortBy, setSortBy] = useState<string>("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // LocalStorage preference loading
  useEffect(() => {
    const savedView = localStorage.getItem("doculens_view_preference");
    if (savedView === "list" || savedView === "grid") {
      setViewPreference(savedView);
    }
  }, []);

  // Update localStorage when view changes
  const handleViewChange = (view: ViewPreference) => {
    setViewPreference(view);
    localStorage.setItem("doculens_view_preference", view);
  };

  // Search Debouncer (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Synchronize URL parameters
  useEffect(() => {
    const params = new URLSearchParams();
    if (currentPage > 1) {
      params.set("page", String(currentPage));
    }
    if (statusFilter !== "all") {
      params.set("status", statusFilter);
    }
    if (typeFilter !== "all") {
      params.set("type", typeFilter);
    }
    if (debouncedSearch) {
      params.set("search", debouncedSearch);
    }

    const queryStr = params.toString();
    router.push(queryStr ? `?${queryStr}` : "/documents/");
  }, [currentPage, statusFilter, typeFilter, debouncedSearch, router]);

  // Fetch Documents list
  const { data, isLoading } = useQuery({
    queryKey: ["documents", currentPage, itemsPerPage, statusFilter, typeFilter, debouncedSearch, sortBy, sortOrder],
    queryFn: async () => {
      let path = `/documents?page=${currentPage}&limit=${itemsPerPage}`;
      if (statusFilter !== "all") {
        path += `&status=${statusFilter}`;
      }
      if (debouncedSearch) {
        path += `&search=${encodeURIComponent(debouncedSearch)}`;
      }
      const res = await api.get<any>(path);
      return res;
    },
  });

  // Document deletion mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete<any>(`/documents/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
  });

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id);
    setSelectedIds((prev) => prev.filter((item) => item !== id));
  };

  // Bulk actions handlers
  const handleSelectAll = (checked: boolean, itemIds: string[]) => {
    if (checked) {
      setSelectedIds((prev) => {
        const unique = new Set([...prev, ...itemIds]);
        return Array.from(unique);
      });
    } else {
      setSelectedIds((prev) => prev.filter((id) => !itemIds.includes(id)));
    }
  };

  const handleSelectOne = (checked: boolean, id: string) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id]);
    } else {
      setSelectedIds((prev) => prev.filter((item) => item !== id));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    try {
      await Promise.all(selectedIds.map((id) => api.delete<any>(`/documents/${id}`)));
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    } catch (error) {
      console.error("Bulk delete failed", error);
    }
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setTypeFilter("all");
    setCurrentPage(1);
  };

  const results = data?.results || [];
  const meta = data?.meta || { total: 0, page: 1, limit: 20, total_pages: 0 };
  const totalCount = meta.total;
  const totalPages = meta.total_pages;

  // Format File Size
  const formatFileSize = (bytes: number) => {
    if (!bytes) return "0 Bytes";
    const k = 1024;
    const dm = 1;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  // Get date in readable format
  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getDocIcon = (type: string) => {
    if (type.includes("pdf")) return <FileText className="text-primary w-4 h-4" />;
    return <FileText className="text-primary w-4 h-4" />;
  };

  // Render Skeleton rows for list view
  const renderListSkeletons = () => {
    return (
      <div data-testid="documents-loading" className="w-full flex flex-col gap-3 p-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3 w-1/3">
              <Skeleton className="w-4 h-4 rounded-sm" />
              <Skeleton className="w-8 h-10 rounded-md" />
              <Skeleton className="w-32 h-4 rounded-sm" />
            </div>
            <Skeleton className="w-24 h-4 rounded-sm" />
            <Skeleton className="w-20 h-4 rounded-sm" />
            <Skeleton className="w-16 h-4 rounded-sm" />
            <Skeleton className="w-20 h-6 rounded-full" />
            <div className="flex gap-2 w-16 justify-end">
              <Skeleton className="w-6 h-6 rounded-full" />
              <Skeleton className="w-6 h-6 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Check if all current page items are selected
  const allCurrentPageSelected =
    results.length > 0 && results.every((doc: any) => selectedIds.includes(doc.id));

  return (
    <AppLayout title="Documents">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-slate-200 dark:border-slate-800 pb-6 mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-text-primary">Documents</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isLoading ? "Loading documents..." : `${totalCount} documents total`}
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="primary"
            size="md"
            onClick={() => router.push("/documents/upload/")}
            className="flex items-center gap-2 shadow-xs"
          >
            <Plus size={16} />
            Upload Documents
          </Button>
        </div>
      </div>

      {/* Toolbar / Filters Panel */}
      <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs mb-6">
        <div className="relative flex-1 max-w-full lg:max-w-[380px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <Search size={18} />
          </span>
          <input
            className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-slate-50 dark:bg-slate-950 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600"
            placeholder="Search by name, vendor, or amount..."
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <select
            className="px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-full text-xs text-slate-700 dark:text-slate-300 font-medium focus:outline-none cursor-pointer"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="all">All Statuses</option>
            <option value="approved">Approved</option>
            <option value="pending_review">Pending Review</option>
            <option value="processing">Processing</option>
            <option value="failed">Failed</option>
          </select>

          {/* Type Filter */}
          <select
            className="px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-full text-xs text-slate-700 dark:text-slate-300 font-medium focus:outline-none cursor-pointer"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="all">All Types</option>
            <option value="invoice">Invoices</option>
            <option value="receipt">Receipts</option>
            <option value="bank_statement">Bank Statements</option>
            <option value="other">Other</option>
          </select>

          {(statusFilter !== "all" || typeFilter !== "all" || searchQuery !== "") && (
            <button
              onClick={handleClearFilters}
              className="text-xs text-primary hover:text-blue-700 font-semibold flex items-center gap-1 ml-2 transition-colors duration-150"
            >
              Clear filters
            </button>
          )}

          <div className="w-[1px] h-6 bg-slate-200 dark:bg-slate-800 mx-2 hidden lg:block"></div>

          {/* View Toggle */}
          <div className="flex bg-slate-100 dark:bg-slate-800 rounded-lg p-1 border border-slate-200 dark:border-slate-700">
            <button
              data-testid="view-list-toggle"
              className={`p-1 rounded transition-all duration-150 ${
                viewPreference === "list"
                  ? "bg-white dark:bg-slate-950 shadow-xs text-primary"
                  : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              }`}
              onClick={() => handleViewChange("list")}
              title="List View"
            >
              <ListIcon size={16} />
            </button>
            <button
              data-testid="view-grid-toggle"
              className={`p-1 rounded transition-all duration-150 ${
                viewPreference === "grid"
                  ? "bg-white dark:bg-slate-950 shadow-xs text-primary"
                  : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              }`}
              onClick={() => handleViewChange("grid")}
              title="Grid View"
            >
              <Grid size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Workspace Contents */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden flex flex-col relative min-h-[400px]">
        {isLoading ? (
          renderListSkeletons()
        ) : totalCount === 0 ? (
          <div className="py-20 flex justify-center items-center">
            <EmptyState
              variant="no-results"
              title="No results found"
              description="Try adjusting your search or filter options to find what you are looking for."
              action={{
                label: "Clear search & filters",
                onClick: handleClearFilters,
              }}
            />
          </div>
        ) : viewPreference === "list" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20">
                  <th className="p-4 w-12">
                    <input
                      type="checkbox"
                      className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                      checked={allCurrentPageSelected}
                      onChange={(e) => handleSelectAll(e.target.checked, results.map((d: any) => d.id))}
                    />
                  </th>
                  <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wider uppercase">Document</th>
                  <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wider uppercase">Vendor</th>
                  <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wider uppercase">Date</th>
                  <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wider uppercase">Type</th>
                  <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wider uppercase text-right">Amount</th>
                  <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wider uppercase">Status</th>
                  <th className="p-4 w-24"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {results.map((doc: any) => {
                  const isChecked = selectedIds.includes(doc.id);
                  const extType = doc.extraction?.document_type || "other";
                  const vendorName = doc.extraction?.vendor_name || "-";
                  const dateStr = formatDate(doc.extraction?.document_date || doc.created_at);
                  const rawAmount = doc.extraction?.total_amount;
                  const currency = doc.extraction?.currency || "IDR";
                  const displayAmount =
                    rawAmount !== null && rawAmount !== undefined
                      ? new Intl.NumberFormat("id-ID", {
                          style: "currency",
                          currency,
                          maximumFractionDigits: 0,
                        }).format(rawAmount)
                      : "-";

                  return (
                    <tr
                      key={doc.id}
                      className={`hover:bg-slate-50/50 dark:hover:bg-slate-950/30 transition-colors group cursor-pointer ${
                        isChecked ? "bg-blue-50/10 dark:bg-blue-950/5" : ""
                      }`}
                    >
                      <td className="p-4" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                          checked={isChecked}
                          onChange={(e) => handleSelectOne(e.target.checked, doc.id)}
                        />
                      </td>
                      <td className="p-4" onClick={() => router.push(`/documents/review/?id=${doc.id}`)}>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-10 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 flex items-center justify-center flex-shrink-0 shadow-2xs">
                            {getDocIcon(doc.file_type)}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[200px]" title={doc.original_filename}>
                              {doc.original_filename}
                            </span>
                            <span className="text-[11px] text-slate-400 mt-0.5">{formatFileSize(doc.file_size)}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-300" onClick={() => router.push(`/documents/review/?id=${doc.id}`)}>
                        {vendorName}
                      </td>
                      <td className="p-4 text-slate-500 dark:text-slate-400" onClick={() => router.push(`/documents/review/?id=${doc.id}`)}>
                        {dateStr}
                      </td>
                      <td className="p-4" onClick={() => router.push(`/documents/review/?id=${doc.id}`)}>
                        <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-full text-[11px] font-medium tracking-wide capitalize">
                          {extType}
                        </span>
                      </td>
                      <td className="p-4 text-right font-mono text-slate-900 dark:text-slate-100 font-semibold" onClick={() => router.push(`/documents/review/?id=${doc.id}`)}>
                        {displayAmount}
                      </td>
                      <td className="p-4" onClick={() => router.push(`/documents/review/?id=${doc.id}`)}>
                        <Badge status={doc.status} />
                      </td>
                      <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                          <button
                            title="View"
                            onClick={() => router.push(`/documents/review/?id=${doc.id}`)}
                            className="p-1 text-slate-400 hover:text-primary dark:hover:text-blue-400 transition-colors"
                          >
                            <Eye size={18} />
                          </button>
                          <button
                            title="Delete"
                            onClick={() => handleDelete(doc.id)}
                            className="p-1 text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div data-testid="documents-grid" className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {results.map((doc: any) => {
              const isChecked = selectedIds.includes(doc.id);
              const extType = doc.extraction?.document_type || "other";
              const vendorName = doc.extraction?.vendor_name || "-";
              const dateStr = formatDate(doc.extraction?.document_date || doc.created_at);
              const rawAmount = doc.extraction?.total_amount;
              const displayAmount = rawAmount !== null && rawAmount !== undefined ? `$${rawAmount.toFixed(2)}` : "-";

              return (
                <div
                  key={doc.id}
                  onClick={() => router.push(`/documents/review/?id=${doc.id}`)}
                  className={`bg-white dark:bg-slate-900 border rounded-xl p-4 flex flex-col gap-4 hover:border-primary hover:shadow-md transition-all duration-200 cursor-pointer relative ${
                    isChecked ? "border-primary bg-blue-50/5 ring-1 ring-primary" : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  {/* Grid Checkbox Header */}
                  <div className="flex items-start justify-between" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                      checked={isChecked}
                      onChange={(e) => handleSelectOne(e.target.checked, doc.id)}
                    />
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 dark:opacity-100">
                      <button
                        title="Delete"
                        onClick={() => handleDelete(doc.id)}
                        className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Icon and metadata */}
                  <div className="flex gap-3">
                    <div className="w-10 h-12 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg flex items-center justify-center flex-shrink-0 shadow-2xs">
                      {getDocIcon(doc.file_type)}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate" title={doc.original_filename}>
                        {doc.original_filename}
                      </span>
                      <span className="text-[11px] text-slate-400 mt-0.5">{formatFileSize(doc.file_size)}</span>
                    </div>
                  </div>

                  {/* Metadata labels */}
                  <div className="grid grid-cols-2 gap-y-2 gap-x-4 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
                    <div>
                      <span className="text-slate-400 block mb-0.5">Vendor</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-full block">
                        {vendorName}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">Date</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300 block">{dateStr}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">Type</span>
                      <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded text-[10px] font-medium inline-block capitalize">
                        {extType}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400 block mb-0.5">Amount</span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{displayAmount}</span>
                    </div>
                  </div>

                  {/* Badge Row */}
                  <div className="mt-auto border-t border-slate-100 dark:border-slate-800 pt-3 flex justify-between items-center">
                    <Badge status={doc.status} />
                    <span className="text-xs text-primary font-semibold flex items-center gap-0.5 hover:underline">
                      Review <ChevronRight size={14} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Footer */}
        {totalCount > 0 && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 flex flex-col sm:flex-row items-center justify-between gap-4 mt-auto">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Showing {(currentPage - 1) * itemsPerPage + 1}–{Math.min(currentPage * itemsPerPage, totalCount)} of{" "}
              {totalCount} documents
            </span>
            <div className="flex items-center gap-3">
              {/* Items Per Page Selector */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Show:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(parseInt(e.target.value, 10));
                    setCurrentPage(1);
                  }}
                  className="px-2 py-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-xs text-slate-600 dark:text-slate-400 focus:outline-none"
                >
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  aria-label="Previous page"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1 rounded border border-slate-200 dark:border-slate-800 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>
                {[...Array(totalPages)].map((_, index) => {
                  const pNum = index + 1;
                  return (
                    <button
                      key={pNum}
                      onClick={() => setCurrentPage(pNum)}
                      className={`w-7 h-7 rounded text-xs font-semibold flex items-center justify-center border transition-all ${
                        currentPage === pNum
                          ? "bg-primary border-primary text-white"
                          : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      {pNum}
                    </button>
                  );
                })}
                <button
                  aria-label="Next page"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1 rounded border border-slate-200 dark:border-slate-800 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Spring animated Bulk Selection Action floating bar */}
        {selectedIds.length > 0 && (
          <div
            data-testid="bulk-actions-bar"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-6 py-3 rounded-xl shadow-lg flex items-center gap-6 z-30 border border-slate-800 animate-slide-up"
          >
            <span className="text-xs font-semibold text-slate-300">{selectedIds.length} selected</span>
            <div className="w-[1px] h-4 bg-slate-700"></div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  // Mock export triggering
                  console.log("Bulk export triggered for ids:", selectedIds);
                }}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-200 hover:text-primary-fixed-dim transition-colors cursor-pointer"
              >
                <Download size={15} /> Export
              </button>
              <button
                onClick={handleBulkDelete}
                className="flex items-center gap-1.5 text-xs font-bold text-red-400 hover:text-red-300 transition-colors cursor-pointer"
              >
                <Trash2 size={15} /> Delete
              </button>
            </div>
            <button
              onClick={() => setSelectedIds([])}
              className="ml-2 p-1 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default function DocumentsPage() {
  return (
    <React.Suspense fallback={
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="animate-spin h-8 w-8 text-blue-600 rounded-full border-4 border-t-transparent" />
      </div>
    }>
      <DocumentsPageContent />
    </React.Suspense>
  );
}

