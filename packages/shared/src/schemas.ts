import { z } from "zod";

// Authentication Schemas
export const RegisterSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters long"),
  name: z.string().min(1, "Name is required").optional(),
});

export const LoginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// Profile Schemas
export const UpdateProfileSchema = z.object({
  name: z.string().min(1, "Name cannot be empty").optional(),
  avatar_url: z.string().url("Invalid avatar URL").optional().nullable(),
});

// Document Upload Schemas
export const PresignSchema = z.object({
  filename: z.string().min(1, "Filename is required"),
  fileType: z.string().refine((val) => {
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/heic",
      "image/tiff",
      "application/pdf"
    ];
    return allowed.includes(val);
  }, {
    message: "Invalid file type. Allowed: JPEG, PNG, WEBP, HEIC, TIFF, PDF."
  }),
  fileSize: z.number().max(10 * 1024 * 1024, "File size exceeds limit of 10MB"), // 10MB limit
});

export const ConfirmSchema = z.object({
  documentId: z.string().uuid("Invalid document ID format"),
});

// Line Item Schema (within updates)
export const LineItemInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Item name is required"),
  description: z.string().optional().nullable(),
  quantity: z.number().optional().nullable(),
  unit: z.string().optional().nullable(),
  unit_price: z.number().optional().nullable(),
  total: z.number().optional().nullable(),
  confidence: z.number().min(0).max(1).optional().nullable(),
  sort_order: z.number().optional(),
});

// Extraction Updates Schema
export const ExtractionUpdateSchema = z.object({
  vendor_name: z.string().optional().nullable(),
  document_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format").optional().nullable(),
  document_type: z.enum(["receipt", "invoice", "bank_statement", "delivery_note", "other"]).optional().nullable(),
  document_number: z.string().optional().nullable(),
  currency: z.string().length(3, "Currency code must be 3 characters (ISO 4217)").optional().nullable(),
  subtotal: z.number().optional().nullable(),
  tax_amount: z.number().optional().nullable(),
  total_amount: z.number().optional().nullable(),
  payment_method: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  line_items: z.array(LineItemInputSchema).optional(),
});

// Document Filter Query Parameters Schema
export const DocumentListQuerySchema = z.object({
  page: z.string().optional().transform(val => val ? Math.max(1, parseInt(val, 10)) : 1),
  limit: z.string().optional().transform(val => val ? Math.min(100, Math.max(1, parseInt(val, 10))) : 10),
  status: z.enum(["pending_upload", "uploaded", "processing", "pending_review", "approved", "failed", "deleted"]).optional(),
  date_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
  date_to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
  vendor_name: z.string().optional(),
  search: z.string().optional(),
});

// CSV Export Request Body Schema
export const ExportCsvSchema = z.object({
  document_ids: z.array(z.string().uuid("Invalid document ID format")).optional(),
  filters: z.object({
    status: z.enum(["pending_upload", "uploaded", "processing", "pending_review", "approved", "failed", "deleted"]).optional(),
    date_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
    date_to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
    vendor_name: z.string().optional(),
    search: z.string().optional(),
  }).optional(),
});
