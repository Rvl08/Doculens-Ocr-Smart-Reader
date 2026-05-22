"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  FileText,
  Download,
  RotateCw,
  Check,
  History,
  Save,
  CheckCircle,
  Plus,
  Trash2,
  AlertTriangle,
  Info,
  ChevronRight,
} from "lucide-react";

import { Sidebar } from "@/components/layout/Sidebar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ConfidenceField } from "@/components/ui/ConfidenceField";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { DocumentPreview, LowConfidenceArea } from "@/components/review/DocumentPreview";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ExtractionUpdateSchema } from "@doculens/shared";

type FormValues = z.infer<typeof ExtractionUpdateSchema>;

export default function DocumentReviewPageClient() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  // Support both /documents/review/?id=uuid (static route) and /documents/[id] (dynamic route)
  const id = (searchParams.get("id") || params?.id) as string;

  // Sidebar collapse state
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  // Time indicator tracker
  const [lastSaved, setLastSaved] = useState<number>(Date.now());
  const [secondsSinceSave, setSecondsSinceSave] = useState<number>(0);

  // Reference for storing baseline AI values
  const baselineValuesRef = useRef<FormValues | null>(null);

  // Fetch document details
  const { data: documentData, isLoading: docLoading } = useQuery({
    queryKey: ["document", id],
    queryFn: () => api.get<any>(`/documents/${id}`),
    enabled: !!id && isAuthenticated,
  });

  // Fetch extraction details
  const { data: extractionData, isLoading: extractionLoading } = useQuery({
    queryKey: ["extraction", id],
    queryFn: () => api.get<any>(`/documents/${id}/extraction`),
    enabled: !!id && isAuthenticated,
  });

  // Setup Form
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(ExtractionUpdateSchema),
    defaultValues: {
      vendor_name: "",
      document_date: "",
      document_type: "invoice",
      document_number: "",
      currency: "IDR",
      subtotal: 0,
      tax_amount: 0,
      total_amount: 0,
      payment_method: "",
      notes: "",
      line_items: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "line_items",
  });

  // Pre-fill form fields once API resolves
  useEffect(() => {
    if (extractionData) {
      const initialFormValues: FormValues = {
        vendor_name: extractionData.vendor_name ?? "",
        document_date: extractionData.document_date ?? "",
        document_type: extractionData.document_type ?? "invoice",
        document_number: extractionData.document_number ?? "",
        currency: extractionData.currency ?? "IDR",
        subtotal: Number(extractionData.subtotal ?? 0),
        tax_amount: Number(extractionData.tax_amount ?? 0),
        total_amount: Number(extractionData.total_amount ?? 0),
        payment_method: extractionData.payment_method ?? "",
        notes: extractionData.notes ?? "",
        line_items:
          extractionData.line_items?.map((item: any) => ({
            id: item.id,
            name: item.name ?? "",
            description: item.description ?? "",
            quantity: Number(item.quantity ?? 1),
            unit: item.unit ?? "",
            unit_price: Number(item.unit_price ?? 0),
            total: Number(item.total ?? 0),
            confidence: Number(item.confidence ?? 1.0),
            sort_order: Number(item.sort_order ?? 0),
          })) ?? [],
      };

      reset(initialFormValues);
      setLastSaved(Date.now());
      setSecondsSinceSave(0);

      // Record baseline values for AI resets
      if (!baselineValuesRef.current) {
        baselineValuesRef.current = initialFormValues;
      }
    }
  }, [extractionData, reset]);

  // Track elapsed seconds since last save
  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsSinceSave((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Sync sidebar collapse state with client storage
  useEffect(() => {
    const stored = localStorage.getItem("sidebar_collapsed");
    if (stored) {
      setSidebarCollapsed(stored === "true");
    }
  }, []);

  // Parse low confidence areas
  const lowConfidenceAreas: LowConfidenceArea[] = useMemo(() => {
    if (!extractionData?.low_confidence_areas_json) return [];
    try {
      const parsed = JSON.parse(extractionData.low_confidence_areas_json);
      return parsed.map((area: any) => ({
        fieldName: area.fieldName ?? area.field_name ?? "",
        confidence: area.confidence ?? 0.5,
        reason: area.reason ?? "Manual verification needed.",
        page: area.page ?? 1,
        x: area.x ?? 0,
        y: area.y ?? 0,
        width: area.width ?? 100,
        height: area.height ?? 30,
      }));
    } catch (e) {
      return [];
    }
  }, [extractionData]);

  // Helper selectors for confidence mapping
  const getConfidenceForField = (fieldName: string): number => {
    const confidenceKey = `${fieldName}_confidence`;
    if (extractionData && confidenceKey in extractionData) {
      return extractionData[confidenceKey] ?? 1.0;
    }
    const area = lowConfidenceAreas.find((a) => a.fieldName === fieldName);
    return area ? area.confidence : 1.0;
  };

  const getReasonForField = (fieldName: string): string | undefined => {
    const area = lowConfidenceAreas.find((a) => a.fieldName === fieldName);
    return area?.reason;
  };

  // Watchers for totals validation
  const watchedSubtotal = watch("subtotal") ?? 0;
  const watchedTaxAmount = watch("tax_amount") ?? 0;
  const watchedTotalAmount = watch("total_amount") ?? 0;
  const watchedLineItems = useWatch({ name: "line_items", control }) ?? [];

  // Line item sum calculation (Quantity * Unit Price)
  const lineItemsSum = useMemo(() => {
    return watchedLineItems.reduce((sum, item) => {
      const qty = Number(item?.quantity ?? 0);
      const price = Number(item?.unit_price ?? 0);
      return sum + qty * price;
    }, 0);
  }, [watchedLineItems]);

  // Form deviation validation indicators
  const showSubtotalMismatch = lineItemsSum > 0 && Math.abs(lineItemsSum - Number(watchedSubtotal)) > 0.01;
  const showTotalMismatch = Math.abs(Number(watchedSubtotal) + Number(watchedTaxAmount) - Number(watchedTotalAmount)) > 0.01;

  // Unreviewed outstanding low/medium-confidence areas count
  const attentionCount = useMemo(() => {
    let count = 0;
    const coreFields = [
      "vendor_name",
      "document_date",
      "document_type",
      "document_number",
      "subtotal",
      "tax_amount",
      "total_amount",
      "payment_method",
    ];
    coreFields.forEach((field) => {
      if (getConfidenceForField(field) <= 0.8) {
        count++;
      }
    });
    return count;
  }, [extractionData, lowConfidenceAreas]);

  // Mutation: Save Draft
  const saveDraftMutation = useMutation({
    mutationFn: (data: FormValues) => api.put<any>(`/documents/${id}/extraction`, data),
    onSuccess: (updatedData) => {
      // Re-initialize dirty baseline with newly saved values
      queryClient.setQueryData(["extraction", id], updatedData);
      setLastSaved(Date.now());
      setSecondsSinceSave(0);
      toast.success("Draft saved successfully!");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to save draft.");
    },
  });

  // Mutation: Approve Document
  const approveMutation = useMutation({
    mutationFn: () => api.post<any>(`/documents/${id}/approve`),
    onSuccess: () => {
      toast.success("Document approved!");
      router.push("/documents/");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to approve document.");
    },
  });

  // 30-Second Dirty State Auto-saver
  useEffect(() => {
    if (!isDirty) return;

    const autoSaveTimer = setTimeout(() => {
      handleSubmit((data) => {
        saveDraftMutation.mutate(data);
      })();
    }, 30000);

    return () => clearTimeout(autoSaveTimer);
  }, [isDirty, handleSubmit, saveDraftMutation]);

  // Reset to Baseline AI Result values
  const handleResetToAI = () => {
    if (baselineValuesRef.current) {
      reset(baselineValuesRef.current);
      toast.info("Fields reset to baseline AI results.");
    }
  };

  // Submit hander for manual save
  const onSaveDraft = handleSubmit((data) => {
    saveDraftMutation.mutate(data);
  });

  const onApproveDocument = () => {
    approveMutation.mutate();
  };

  // Handle route protections loading screen
  if (authLoading || docLoading || extractionLoading) {
    return (
      <div className="flex h-screen bg-slate-50 overflow-hidden">
        <Sidebar collapsed={sidebarCollapsed} onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)} />
        <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 gap-4">
          <Skeleton className="h-10 w-48 rounded" />
          <div className="flex items-center gap-3">
            <svg className="animate-spin h-6 w-6 text-primary" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <span className="text-sm text-text/60 font-semibold tracking-wide uppercase">
              Loading Document extraction...
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="flex h-screen bg-surface-container-lowest font-body-md text-on-surface overflow-hidden antialiased">
      {/* Sidebar Navigation */}
      <Sidebar collapsed={sidebarCollapsed} onToggleCollapse={() => {
        const next = !sidebarCollapsed;
        setSidebarCollapsed(next);
        localStorage.setItem("sidebar_collapsed", String(next));
      }} />

      {/* Workspace Panel */}
      <div className="flex flex-col flex-1 h-screen overflow-hidden">
        {/* Custom Header Topbar */}
        <header className="flex-none h-[56px] bg-white border-b border-border flex items-center justify-between px-6 z-10 shadow-sm relative select-none">
          {/* Left Arrow Back */}
          <div className="flex items-center gap-2 w-[30%]">
            <button
              onClick={() => router.push("/documents/")}
              className="p-2 -ml-2 rounded text-text/60 hover:bg-slate-50 transition-colors flex items-center group font-medium text-sm"
            >
              <ArrowLeft className="h-4 w-4 mr-2 group-hover:-translate-x-0.5 transition-transform" />
              <span className="hidden sm:inline">Back to Documents</span>
            </button>
          </div>

          {/* Center Document Title */}
          <div className="flex-1 flex justify-center w-[40%]">
            <span className="font-medium text-text text-sm flex items-center gap-2">
              <FileText className="h-[18px] w-[18px] text-text/50" />
              {documentData?.original_filename || "Document Review"}
            </span>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center justify-end gap-3 w-[30%]">
            <span className="text-xs text-text/40 hidden xl:block mr-2">
              {secondsSinceSave === 0
                ? "Draft saved just now"
                : `Draft saved ${secondsSinceSave} seconds ago`}
            </span>
            <button className="h-[38px] px-3 rounded-lg text-text/60 hover:bg-slate-50 font-semibold text-xs transition-colors hidden md:flex items-center gap-1.5 border border-border bg-white shadow-sm">
              <Download className="h-4 w-4" />
              Download original
            </button>
            <button
              onClick={onApproveDocument}
              className="h-[38px] px-4 rounded-lg bg-success text-white font-semibold text-xs hover:bg-success/90 transition-colors shadow-sm flex items-center gap-2"
            >
              <Check className="h-4 w-4" />
              Approve
            </button>
          </div>
        </header>

        {/* Main Content Split Panels */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Panel: Bounding Annotation Canvas (42% width) */}
          <div className="w-[42%] border-r border-border h-full overflow-hidden flex flex-col">
            <DocumentPreview
              documentId={id}
              originalFilename={documentData?.original_filename || ""}
              fileType={documentData?.file_type || ""}
              lowConfidenceAreas={lowConfidenceAreas}
            />
          </div>

          {/* Right Panel: Extraction Form (58% width) */}
          <div className="w-[58%] bg-white flex flex-col h-full overflow-hidden">
            {/* Scrollable Form Container */}
            <div className="flex-1 overflow-y-auto custom-scrollbar relative">
              <div className="w-full max-w-[560px] mx-auto p-6 pb-32">
                {/* Status Attention Banner */}
                {attentionCount > 0 ? (
                  <div className="bg-warning/10 border border-warning/20 rounded-lg p-4 mb-6 flex items-start gap-3 shadow-sm select-none animate-in fade-in slide-in-from-top-4 duration-300">
                    <AlertTriangle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h3 className="font-bold text-sm text-text mb-1">
                        {attentionCount} fields need your attention
                      </h3>
                      <p className="text-xs text-text/60 flex items-center justify-between">
                        Please review low-confidence extractions.
                        <span className="font-mono text-xs text-text/40 font-medium">
                          {7 - attentionCount}/7 verified
                        </span>
                      </p>
                      <div className="w-full h-1.5 bg-black/5 rounded-full mt-3 overflow-hidden">
                        <div
                          className="h-full bg-warning rounded-full transition-all duration-500"
                          style={{ width: `${Math.round(((7 - attentionCount) / 7) * 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-success/10 border border-success/20 rounded-lg p-4 mb-6 flex items-start gap-3 shadow-sm select-none">
                    <CheckCircle className="h-5 w-5 text-success shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h3 className="font-bold text-sm text-text">All fields verified</h3>
                      <p className="text-xs text-text/60 mt-0.5">
                        Extraction accuracy is high. Ready for approval.
                      </p>
                    </div>
                  </div>
                )}

                {/* Form Fields */}
                <form onSubmit={onSaveDraft} className="flex flex-col gap-6" data-testid="review-form">
                  {/* Document Info Section */}
                  <div>
                    <h2 className="text-[11px] font-bold text-text/40 uppercase mb-4 tracking-wider select-none">
                      Document Info
                    </h2>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                      {/* Vendor Name */}
                      <div className="col-span-2">
                        <ConfidenceField
                          label="Vendor Name"
                          id="vendor_name"
                          value={getConfidenceForField("vendor_name")}
                          reason={getReasonForField("vendor_name")}
                        >
                          <input
                            id="vendor_name"
                            {...register("vendor_name")}
                            className="w-full h-11 px-3.5 rounded-lg border border-border bg-white text-text font-normal text-sm transition-all focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                          />
                        </ConfidenceField>
                      </div>

                      {/* Invoice Date */}
                      <div className="col-span-1">
                        <ConfidenceField
                          label="Invoice Date"
                          id="document_date"
                          value={getConfidenceForField("document_date")}
                          reason={getReasonForField("document_date")}
                        >
                          <input
                            id="document_date"
                            {...register("document_date")}
                            className="w-full h-11 px-3.5 rounded-lg border border-border bg-white text-text font-normal text-sm transition-all focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                          />
                        </ConfidenceField>
                      </div>

                      {/* Document Type Dropdown */}
                      <div className="col-span-1 flex flex-col gap-1.5">
                        <label className="text-xs font-semibold uppercase tracking-wider text-text/60 select-none">
                          Document Type
                        </label>
                        <select
                          {...register("document_type")}
                          className="w-full h-11 px-3.5 rounded-lg border border-border bg-white text-text font-normal text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                        >
                          <option value="invoice">Invoice</option>
                          <option value="receipt">Receipt</option>
                          <option value="bank_statement">Bank Statement</option>
                          <option value="delivery_note">Delivery Note</option>
                          <option value="other">Other</option>
                        </select>
                      </div>

                      {/* Invoice Number */}
                      <div className="col-span-2">
                        <ConfidenceField
                          label="Invoice Number"
                          id="document_number"
                          value={getConfidenceForField("document_number")}
                          reason={getReasonForField("document_number")}
                        >
                          <input
                            id="document_number"
                            {...register("document_number")}
                            className="w-full h-11 px-3.5 rounded-lg border border-border bg-white text-text font-normal text-sm transition-all focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                          />
                        </ConfidenceField>
                      </div>
                    </div>
                  </div>

                  <div className="h-px bg-border w-full my-2"></div>

                  {/* Financials Section */}
                  <div>
                    <h2 className="text-[11px] font-bold text-text/40 uppercase mb-4 tracking-wider select-none">
                      Financials
                    </h2>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                      {/* Subtotal */}
                      <div className="col-span-1">
                        <ConfidenceField
                          label="Subtotal"
                          id="subtotal"
                          value={getConfidenceForField("subtotal")}
                          reason={getReasonForField("subtotal")}
                        >
                          <input
                            type="number"
                            step="any"
                            id="subtotal"
                            {...register("subtotal", { valueAsNumber: true })}
                            className="w-full h-11 px-3.5 rounded-lg border border-border bg-white text-text font-normal text-sm transition-all focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                          />
                        </ConfidenceField>
                      </div>

                      {/* Tax Amount */}
                      <div className="col-span-1">
                        <ConfidenceField
                          label="Tax"
                          id="tax_amount"
                          value={getConfidenceForField("tax_amount")}
                          reason={getReasonForField("tax_amount")}
                        >
                          <input
                            type="number"
                            step="any"
                            id="tax_amount"
                            {...register("tax_amount", { valueAsNumber: true })}
                            className="w-full h-11 px-3.5 rounded-lg border border-border bg-white text-text font-normal text-sm transition-all focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                          />
                        </ConfidenceField>
                      </div>

                      {/* Total Amount (LOW CONFIDENCE HIGHLIGHT) */}
                      <div className="col-span-2">
                        <ConfidenceField
                          label="Total Amount"
                          id="total_amount"
                          value={getConfidenceForField("total_amount")}
                          reason={getReasonForField("total_amount")}
                        >
                          <input
                            type="number"
                            step="any"
                            id="total_amount"
                            {...register("total_amount", { valueAsNumber: true })}
                            className="w-full h-11 px-3.5 rounded-lg border border-border bg-white text-text font-normal text-sm transition-all focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                          />
                        </ConfidenceField>
                        {showTotalMismatch && (
                          <p className="text-[11px] text-error mt-1.5 ml-1 flex items-center gap-1 font-medium animate-in fade-in duration-200">
                            <AlertTriangle className="h-3 w-3" />
                            Sum of subtotal and tax does not match extracted total.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="h-px bg-border w-full my-2"></div>

                  {/* Line Items Section */}
                  <div>
                    <div className="flex items-center justify-between mb-4 select-none">
                      <h2 className="text-[11px] font-bold text-text/40 uppercase tracking-wider">
                        Line Items
                      </h2>
                      <button
                        type="button"
                        onClick={() =>
                          append({
                            name: "",
                            description: "",
                            quantity: 1,
                            unit: "",
                            unit_price: 0,
                            total: 0,
                            confidence: 1.0,
                            sort_order: fields.length,
                          })
                        }
                        className="text-xs font-semibold text-primary hover:text-primary-hover flex items-center gap-1 transition-colors"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Item
                      </button>
                    </div>

                    {/* Table grid */}
                    <div className="border border-border rounded-lg overflow-hidden bg-slate-50/50">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-border select-none">
                            <th className="text-[10px] font-bold uppercase tracking-wider text-text/50 py-2.5 px-3 w-[55%]">
                              Item
                            </th>
                            <th className="text-[10px] font-bold uppercase tracking-wider text-text/50 py-2.5 px-3 w-[15%] text-right">
                              Qty
                            </th>
                            <th className="text-[10px] font-bold uppercase tracking-wider text-text/50 py-2.5 px-3 w-[20%] text-right">
                              Unit Price
                            </th>
                            <th className="py-2.5 px-3 w-[10%] text-center"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {fields.map((field, index) => (
                            <tr
                              key={field.id}
                              data-testid="line-item-row"
                              className="border-b border-border hover:bg-white transition-colors group"
                            >
                              {/* Item Name */}
                              <td className="py-1 px-1">
                                <span className="sr-only">{watch(`line_items.${index}.name`)}</span>
                                <input
                                  type="text"
                                  {...register(`line_items.${index}.name` as const)}
                                  className="w-full bg-transparent border border-transparent hover:border-border focus:border-primary focus:bg-white rounded px-2 py-1.5 text-xs text-text focus:outline-none focus:ring-2 focus:ring-primary/10"
                                />
                              </td>

                              {/* Quantity */}
                              <td className="py-1 px-1">
                                <input
                                  type="number"
                                  step="any"
                                  {...register(`line_items.${index}.quantity` as const, { valueAsNumber: true })}
                                  className="w-full bg-transparent border border-transparent hover:border-border focus:border-primary focus:bg-white rounded px-2 py-1.5 text-xs font-mono text-right text-text focus:outline-none focus:ring-2 focus:ring-primary/10"
                                />
                              </td>

                              {/* Unit Price */}
                              <td className="py-1 px-1">
                                <input
                                  type="number"
                                  step="any"
                                  {...register(`line_items.${index}.unit_price` as const, { valueAsNumber: true })}
                                  className="w-full bg-transparent border border-transparent hover:border-border focus:border-primary focus:bg-white rounded px-2 py-1.5 text-xs font-mono text-right text-text focus:outline-none focus:ring-2 focus:ring-primary/10"
                                />
                              </td>

                              {/* Delete button */}
                              <td className="py-1 px-2 text-center">
                                <button
                                  type="button"
                                  data-testid="delete-item-button"
                                  onClick={() => remove(index)}
                                  className="text-text/40 hover:text-error opacity-0 group-hover:opacity-100 transition-all p-1 rounded hover:bg-error/5"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-slate-50 border-t border-border select-none">
                            <td className="py-2.5 px-3 text-xs font-bold text-text/50 text-right" colSpan={2}>
                              Auto-sum:
                            </td>
                            <td className="py-2.5 px-3 text-xs font-mono font-bold text-right text-text">
                              {lineItemsSum.toLocaleString("en-US")}
                            </td>
                            <td></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                    {showSubtotalMismatch && (
                      <p className="text-[11px] text-error mt-2 ml-1 flex items-center gap-1 font-medium animate-in fade-in duration-200">
                        <AlertTriangle className="h-3 w-3" />
                        Sum of line items does not match subtotal.
                      </p>
                    )}
                  </div>

                  <div className="h-px bg-border w-full my-2"></div>

                  {/* Internal Notes */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-text/60 select-none">
                      Internal Notes
                    </label>
                    <textarea
                      {...register("notes")}
                      className="w-full bg-transparent border border-border focus:border-primary rounded-lg p-3 text-xs text-text focus:outline-none focus:ring-2 focus:ring-primary/10 transition-all min-h-[80px] resize-y"
                      placeholder="Add any internal processing notes about this document..."
                    ></textarea>
                  </div>
                </form>
              </div>
            </div>

            {/* Sticky Bottom Actions footer */}
            <div className="h-[72px] bg-white border-t border-border shadow-[0_-4px_12px_rgba(0,0,0,0.02)] flex-none flex items-center justify-between px-6 z-20 select-none">
              <button
                type="button"
                onClick={handleResetToAI}
                className="text-xs font-bold text-text/60 hover:text-text flex items-center gap-1.5 transition-colors border border-transparent p-2 rounded-lg hover:bg-slate-50"
              >
                <History className="h-[18px] w-[18px]" />
                Reset to AI result
              </button>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onSaveDraft}
                  className="h-[38px] px-4 rounded-lg border border-border bg-white text-text font-semibold text-xs hover:bg-slate-50 transition-colors shadow-sm"
                >
                  Save draft
                </button>
                <button
                  type="button"
                  onClick={onApproveDocument}
                  className="h-[38px] px-6 rounded-lg bg-success text-white font-semibold text-xs hover:bg-success/90 transition-colors shadow-sm flex items-center gap-2"
                >
                  <CheckCircle className="h-4 w-4" />
                  Approve document
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
