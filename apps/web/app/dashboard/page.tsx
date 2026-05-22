"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FileText,
  Clock,
  CheckCircle,
  HardDrive,
  Plus,
  Eye,
  Download,
  Trash2,
  Scan,
  Users,
  Search,
  PieChart,
  Loader,
  ArrowUpRight,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

// React hook to count up values from 0 to target over duration ms
function useCountUp(targetValue: number, duration: number = 800) {
  const [count, setCount] = useState<number>(0);

  useEffect(() => {
    let start = 0;
    const end = targetValue;
    if (end === 0) {
      setCount(0);
      return;
    }

    const incrementTime = 16; // ~60fps
    const totalFrames = Math.max(1, Math.floor(duration / incrementTime));
    const increment = end / totalFrames;

    let frame = 0;
    const timer = setInterval(() => {
      frame++;
      if (frame >= totalFrames) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(Math.ceil(frame * increment));
      }
    }, incrementTime);

    return () => clearInterval(timer);
  }, [targetValue, duration]);

  return count;
}

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const firstName = user?.name ? user.name.split(" ")[0] : "User";
  const queryClient = useQueryClient();

  // Query: get overall usage information
  const { data: usage, isLoading: isUsageLoading } = useQuery({
    queryKey: ["user-usage"],
    queryFn: () => api.get<{ documents_used: number; documents_limit: number | null; period: string; plan: string }>("/user/usage"),
  });

  // Query: get general documents list (used for stats and recent documents table)
  const { data: documentsData, isLoading: isDocumentsLoading } = useQuery({
    queryKey: ["documents"],
    queryFn: () => api.get<{ results: Array<{ id: string; original_filename: string; status: string; created_at: string; file_type: string }>; meta: { total: number } }>("/documents"),
  });

  // Query: background processing queue polling every 5 seconds
  const { data: processingDocs } = useQuery({
    queryKey: ["documents", "processing"],
    queryFn: () => api.get<{ results: Array<{ id: string }>; meta: { total: number } }>("/documents?status=processing"),
    refetchInterval: 5000,
  });

  // Mutation: delete a document
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete<{ message: string }>(`/documents/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      queryClient.invalidateQueries({ queryKey: ["documents", "processing"] });
      queryClient.invalidateQueries({ queryKey: ["user-usage"] });
    },
  });

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id);
  };

  const results = documentsData?.results || [];
  const totalCount = documentsData?.meta?.total ?? results.length;

  // Process stats
  const pendingReviewCount = results.filter((doc: any) => doc.status === "pending_review").length;
  const approvedCount = results.filter((doc: any) => doc.status === "approved").length;

  // Count up animated values
  const animatedTotal = useCountUp(totalCount);
  const animatedPending = useCountUp(pendingReviewCount);
  const animatedApproved = useCountUp(approvedCount);

  // Storage Used calculation
  const totalSizeBytes = results.reduce((sum: number, doc: any) => sum + (doc.file_size || 0), 0);
  const totalSizeMB = totalSizeBytes / (1024 * 1024);
  const storageUsedFormatted = totalSizeMB.toFixed(1);

  // Subscription plan capacity logic
  const plan = user?.plan || "free";
  const limitMB = plan === "free" ? 5000 : plan === "pro" ? 20000 : 100000;
  const storageLimitFormatted = String(limitMB);
  const progressPercentage = Math.min(100, (totalSizeMB / limitMB) * 100);

  // Recent 5 documents list
  const recentDocs = results.slice(0, 5);

  // Filter processing/uploaded items for processing queue
  const queueDocs = processingDocs?.results || [];
  const activeQueueItems = queueDocs.filter(
    (doc: any) => doc.status === "processing" || doc.status === "uploaded"
  );

  // Quick Action mappings
  const quickActions = [
    {
      label: "Scan OCR",
      icon: Scan,
      onClick: () => router.push("/documents/upload/"),
    },
    {
      label: "Vendors",
      icon: Users,
      onClick: () => router.push("/documents/"),
    },
    {
      label: "Search",
      icon: Search,
      onClick: () => router.push("/documents/"),
    },
    {
      label: "Reports",
      icon: PieChart,
      onClick: () => router.push("/export/"),
    },
  ];

  const isLoading = isUsageLoading || isDocumentsLoading;

  // Empty state rendering
  if (!isLoading && totalCount === 0) {
    return (
      <AppLayout title="Dashboard">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
          <div>
            <h2 className="text-xl font-semibold text-text-primary mb-1">
              Good morning, {firstName} 👋
            </h2>
            <p className="text-sm text-text-secondary">
              Overview of your document processing and AI insights.
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs py-16 flex justify-center items-center">
          <EmptyState
            variant="no-documents"
            title="No documents yet"
            description="Upload your first document to start extracting data with precision AI."
            action={{
              label: "Upload Document",
              onClick: () => router.push("/documents/upload/"),
            }}
          />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Dashboard">
      {/* Top Welcome Greeting Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
        <div>
          <h2 className="text-xl font-bold text-text-primary mb-1">
            Good morning, {firstName} 👋
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Overview of your document processing and AI insights.
          </p>
        </div>
        <div>
          <Button
            variant="primary"
            size="md"
            onClick={() => router.push("/documents/upload/")}
            className="flex items-center gap-2 font-semibold shadow-xs"
          >
            <Plus size={16} />
            New Analysis
          </Button>
        </div>
      </div>

      {isLoading && (
        <div className="flex flex-col items-center justify-center p-4 mb-6 rounded-xl border border-blue-100 bg-blue-50/30 dark:border-blue-900/30 dark:bg-blue-950/10">
          <div className="flex items-center gap-2">
            <Loader className="w-4 h-4 text-primary animate-spin" />
            <span className="font-semibold text-xs text-primary">
              Loading your workspace...
            </span>
          </div>
        </div>
      )}

      {/* 4-Card Statistics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {/* Total Documents Card */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col justify-between hover:shadow-md transition-all duration-200">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-primary dark:text-blue-400">
              <FileText className="w-5 h-5" />
            </div>
            <span className="flex items-center text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 dark:text-emerald-400 px-2 py-1 rounded-full">
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" /> +3 this week
            </span>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Total Documents</p>
            <h3 data-testid="total-documents-value" className="text-4xl font-extrabold text-slate-900 dark:text-white leading-none">
              {animatedTotal}
            </h3>
          </div>
        </div>

        {/* Pending Review Card */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col justify-between hover:shadow-md transition-all duration-200">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-full bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-500 dark:text-amber-400">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Pending Review</p>
            <div className="flex items-end gap-2">
              <h3 data-testid="pending-review-value" className="text-4xl font-extrabold text-slate-900 dark:text-white leading-none">
                {animatedPending}
              </h3>
              <span className="text-xs font-medium text-amber-500 mb-0.5">Need your attention</span>
            </div>
          </div>
        </div>

        {/* Approved Card */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col justify-between hover:shadow-md transition-all duration-200">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-500 dark:text-emerald-400">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Approved</p>
            <h3 data-testid="approved-value" className="text-4xl font-extrabold text-slate-900 dark:text-white leading-none">
              {animatedApproved}
            </h3>
          </div>
        </div>

        {/* Storage Used Card */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col justify-between hover:shadow-md transition-all duration-200">
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-500 dark:text-indigo-400">
              <HardDrive className="w-5 h-5" />
            </div>
          </div>
          <div className="w-full">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5 flex justify-between">
              <span>Storage Used</span>
              <span data-testid="storage-used-value" className="font-mono text-slate-750 dark:text-slate-350">{storageUsedFormatted} / {storageLimitFormatted} MB</span>
            </p>
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden mt-1.5">
              <div
                className="bg-primary h-full rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column (Recent Documents) */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Recent Documents</h3>
            <button
              onClick={() => router.push("/documents/")}
              className="text-primary hover:text-primary-hover font-semibold text-xs transition-colors hover:underline"
            >
              View All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold text-xs uppercase tracking-wider">
                  <th className="py-3.5 px-6 w-12"></th>
                  <th className="py-3.5 px-6">Document</th>
                  <th className="py-3.5 px-6">Vendor</th>
                  <th className="py-3.5 px-6">Date</th>
                  <th className="py-3.5 px-6 text-right">Amount</th>
                  <th className="py-3.5 px-6 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {recentDocs.map((doc: any) => {
                  const hasExtraction = !!doc.extraction;
                  const vendor = hasExtraction ? doc.extraction.vendor_name : "-";
                  const dateStr = doc.created_at
                    ? new Date(doc.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "-";
                  const formattedAmount =
                    hasExtraction && doc.extraction.total_amount !== null
                      ? new Intl.NumberFormat("id-ID", {
                          style: "currency",
                          currency: doc.extraction.currency || "IDR",
                          maximumFractionDigits: 0,
                        }).format(Number(doc.extraction.total_amount))
                      : "-";

                  // Status style indicator color matches
                  const isReviewColor = doc.status === "pending_review";

                  return (
                    <tr
                      key={doc.id}
                      className="border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group relative"
                    >
                      <td className="py-4 px-6">
                        <div
                          className={`w-10 h-12 border rounded-lg flex items-center justify-center transition-all ${
                            isReviewColor
                              ? "bg-amber-50/50 border-amber-200/50 dark:bg-amber-950/20 dark:border-amber-800/40 text-amber-500"
                              : "bg-blue-50/50 border-blue-200/50 dark:bg-blue-950/20 dark:border-blue-800/40 text-primary"
                          }`}
                        >
                          <FileText className="w-5 h-5" />
                        </div>
                      </td>
                      <td className="py-4 px-6 font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                        {doc.original_filename}
                      </td>
                      <td className="py-4 px-6 text-slate-500 dark:text-slate-400">
                        {vendor}
                      </td>
                      <td className="py-4 px-6 text-slate-500 dark:text-slate-400 font-mono text-xs">
                        {dateStr}
                      </td>
                      <td className="py-4 px-6 text-right text-slate-900 dark:text-white font-semibold font-mono text-xs">
                        {formattedAmount}
                      </td>
                      <td className="py-4 px-6 text-center">
                        <Badge status={doc.status} />
                      </td>

                      {/* Hover action bar overlay */}
                      <td className="absolute right-6 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-white dark:bg-slate-900 shadow-lg rounded-lg border border-slate-200 dark:border-slate-850 p-1 flex gap-1 z-10">
                        <button
                          onClick={() => router.push(`/documents/review/?id=${doc.id}`)}
                          className="p-1.5 text-slate-500 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors"
                          title="View"
                        >
                          <Eye size={15} data-lucide="eye" />
                        </button>
                        <button
                          onClick={() => window.open(doc.r2_key, "_blank")}
                          className="p-1.5 text-slate-500 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors"
                          title="Download"
                        >
                          <Download size={15} data-lucide="download" />
                        </button>
                        <button
                          onClick={() => handleDelete(doc.id)}
                          className="p-1.5 text-slate-500 hover:text-error hover:bg-red-50 dark:hover:bg-red-950/20 rounded transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={15} data-lucide="trash-2" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column (Widgets Grid) */}
        <div className="lg:col-span-4 flex flex-col gap-8">
          {/* Quick Actions Card */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-4">
              {quickActions.map((action, i) => {
                const Icon = action.icon;
                return (
                  <button
                    key={i}
                    onClick={action.onClick}
                    className="flex flex-col items-center justify-center p-4 border border-slate-250 dark:border-slate-800 rounded-xl hover:border-primary hover:bg-blue-50/50 dark:hover:bg-blue-950/10 hover:text-primary transition-all duration-200 group active:scale-95 cursor-pointer"
                  >
                    <Icon className="w-5 h-5 text-slate-400 group-hover:text-primary mb-2 transition-colors" />
                    <span className="font-semibold text-xs text-slate-700 dark:text-slate-350 group-hover:text-primary transition-colors">
                      {action.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Processing Queue Widget */}
          <div data-testid="processing-queue" className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 flex-1">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Processing Queue</h3>
              <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs px-2 py-0.5 rounded font-mono font-semibold">
                {activeQueueItems.length} Active
              </span>
            </div>
            
            <div className="space-y-3">
              {activeQueueItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/30 dark:bg-slate-900/30">
                  <CheckCircle className="w-8 h-8 text-emerald-500 mb-2 opacity-80" />
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-350">All caught up</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">No active processing tasks.</p>
                </div>
              ) : (
                activeQueueItems.map((doc: any) => (
                  <div
                    key={doc.id}
                    className="p-3 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50"
                  >
                    <div className="flex items-center gap-3">
                      <Loader className="w-4 h-4 text-primary animate-spin" />
                      <div>
                        <p className="font-semibold text-xs text-slate-800 dark:text-slate-200 truncate max-w-[150px]">
                          {doc.original_filename}
                        </p>
                        <p className="text-[10px] text-slate-500">Extracting data...</p>
                      </div>
                    </div>
                    <span className="font-semibold text-[10px] text-primary bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full">
                      Active
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
