"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { UploadCloud, CheckCircle2, AlertTriangle, ArrowRight, RefreshCw, FileText } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { DropZone } from "@/components/upload/DropZone";
import { FileCard } from "@/components/ui/FileCard";
import { useUpload } from "@/hooks/useUpload";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function UploadPage() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    files,
    addFiles,
    removeFile,
    retryFile,
    uploadAll,
    resetQueue,
    isUploading,
    isSuccess,
  } = useUpload();

  // Query: Get monthly user usage and remaining upload quota
  const { data: usage } = useQuery({
    queryKey: ["user-usage"],
    queryFn: async () => {
      return await api.get<{
        documents_used: number;
        documents_limit: number;
        plan: string;
      }>("/user/usage");
    },
  });

  const remainingQuota = useMemo(() => {
    if (!usage) return 0;
    return Math.max(0, usage.documents_limit - usage.documents_used);
  }, [usage]);

  const planNameFormatted = useMemo(() => {
    if (!usage?.plan) return "Free";
    return usage.plan.charAt(0).toUpperCase() + usage.plan.slice(1);
  }, [usage]);

  // Derived current step: 1, 2, or 3
  const currentStep = useMemo(() => {
    if (isSuccess) return 3;
    if (isUploading) return 2;
    return 1;
  }, [isUploading, isSuccess]);

  const steps = [
    { id: 1, name: "Select Files" },
    { id: 2, name: "Processing" },
    { id: 3, name: "Review" },
  ];

  return (
    <AppLayout title="Upload Documents">
      <div className="max-w-4xl mx-auto py-6 px-4">
        
        {/* Stepper Header */}
        <div className="mb-10">
          <div className="flex items-center justify-between relative max-w-xl mx-auto">
            {steps.map((step, idx) => (
              <React.Fragment key={step.id}>
                {/* Step Circle */}
                <div className="flex flex-col items-center z-10">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300 border-2 ${
                      currentStep >= step.id
                        ? "bg-primary border-primary text-white shadow-[0_0_12px_rgba(59,130,246,0.3)]"
                        : "bg-surface-raised border-border text-on-surface-variant"
                    }`}
                  >
                    {currentStep > step.id ? (
                      <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
                    ) : (
                      step.id
                    )}
                  </div>
                  <span
                    className={`mt-2.5 text-xs font-semibold tracking-wide transition-colors duration-300 ${
                      currentStep === step.id
                        ? "text-primary font-bold"
                        : "text-on-surface-variant"
                    }`}
                  >
                    {step.name}
                  </span>
                </div>

                {/* Connecting Line */}
                {idx < steps.length - 1 && (
                  <div className="flex-1 h-[2px] bg-border-strong relative mx-4 -mt-6">
                    <div
                      className="absolute inset-0 bg-primary transition-all duration-500"
                      style={{
                        width:
                          currentStep > step.id
                            ? "100%"
                            : "0%",
                      }}
                    />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Dynamic Step Content */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-8 shadow-xs">
          
          {/* STEP 1: Select Files */}
          {currentStep === 1 && (
            <div>
              {/* Header */}
              <div className="mb-6">
                <h2 className="text-xl font-bold text-slate-950 dark:text-white mb-1">
                  Upload files for OCR
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Upload your invoices, receipts, or bills to begin automated OCR extraction.
                </p>
              </div>

              {/* Quota warning banner */}
              {usage && (
                <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl p-4 flex items-start gap-3 mb-6">
                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-500 shrink-0 mt-0.5" />
                  <div className="text-sm text-amber-800 dark:text-amber-300 font-medium">
                    You have {remainingQuota} uploads remaining this month on your {planNameFormatted} plan.
                  </div>
                </div>
              )}

              {/* DropZone component */}
              <DropZone
                onFilesSelected={(newFiles) => addFiles(newFiles)}
                maxSize={usage?.plan === "free" ? 10 * 1024 * 1024 : 50 * 1024 * 1024}
              />

              {/* Selected Files Queue */}
              {files.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center justify-between">
                    <span>Queue List ({files.length})</span>
                    <button
                      onClick={resetQueue}
                      className="text-xs text-error hover:underline font-semibold"
                    >
                      Clear All
                    </button>
                  </h3>
                  <div className="grid grid-cols-1 gap-4 max-h-[300px] overflow-y-auto pr-1">
                    {files.map((file) => (
                      <FileCard
                        key={file.id}
                        file={file}
                        onRemove={removeFile}
                        onRetry={retryFile}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Action Footer */}
              <div className="mt-8 border-t border-slate-100 dark:border-slate-800 pt-6 flex justify-end">
                <button
                  onClick={uploadAll}
                  disabled={files.length === 0}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold tracking-wide transition-all ${
                    files.length === 0
                      ? "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-600 cursor-not-allowed"
                      : "bg-primary text-white hover:bg-blue-600 hover:shadow-lg hover:shadow-blue-500/20 active:scale-[0.98]"
                  }`}
                >
                  Upload & Process
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Processing */}
          {currentStep === 2 && (
            <div className="py-6">
              {/* Header */}
              <div className="text-center max-w-md mx-auto mb-8">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/40 text-primary mb-4 animate-spin">
                  <RefreshCw className="w-6 h-6 stroke-[2]" />
                </div>
                <h2 className="text-xl font-bold text-slate-950 dark:text-white mb-2">
                  Analyzing Documents
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  AI is reading your documents. Extracting structured metadata fields.
                </p>
              </div>

              {/* Processing file list */}
              <div className="grid grid-cols-1 gap-4 max-h-[400px] overflow-y-auto pr-1">
                {files.map((file) => (
                  <FileCard
                    key={file.id}
                    file={file}
                    onRetry={retryFile}
                  />
                ))}
              </div>
            </div>
          )}

          {/* STEP 3: Complete / Review */}
          {currentStep === 3 && (
            <div className="py-6">
              {/* Header */}
              <div className="text-center max-w-md mx-auto mb-10">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-green-50 dark:bg-green-950/40 text-success mb-4">
                  <CheckCircle2 className="w-8 h-8 stroke-[2.5]" />
                </div>
                <h2 className="text-2xl font-bold text-slate-950 dark:text-white mb-2">
                  All done!
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Your enqueued uploads are finalized and details have been extracted successfully.
                </p>
              </div>

              {/* Completed items list */}
              <div className="mb-8">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4 border-b border-slate-100 dark:border-slate-800 pb-2">
                  Processed Files ({files.length})
                </h3>
                <div className="grid grid-cols-1 gap-3 max-h-[300px] overflow-y-auto pr-1">
                  {files.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between p-4 border border-slate-100 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-900/50"
                    >
                      <div className="flex items-center gap-3 min-w-0 pr-4">
                        <div className="w-9 h-9 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5 text-success" />
                        </div>
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {file.file.name}
                        </span>
                      </div>
                      <span className="text-xs font-semibold bg-green-500/10 dark:bg-green-500/20 text-success px-3 py-1 rounded-full border border-green-500/10 uppercase tracking-wide">
                        Extracted
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 pt-6">
                <button
                  onClick={resetQueue}
                  className="w-full sm:w-auto px-5 py-2.5 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 rounded-lg text-sm font-semibold tracking-wide transition-colors active:scale-[0.98]"
                >
                  Upload more
                </button>
                <button
                  onClick={() => router.push("/documents/")}
                  className="w-full sm:w-auto px-5 py-2.5 bg-primary text-white hover:bg-blue-600 rounded-lg text-sm font-bold tracking-wide hover:shadow-lg hover:shadow-blue-500/20 transition-all active:scale-[0.98]"
                >
                  Review Documents
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </AppLayout>
  );
}
