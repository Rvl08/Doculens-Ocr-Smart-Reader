export interface User {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  password_hash: string | null;
  email_verified: number; // SQLite INTEGER (0 or 1)
  plan: "free" | "pro" | "business";
  created_at: string;
  updated_at: string;
}

export interface Session {
  id: string;
  user_id: string;
  expires_at: string;
  created_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan: string;
  status: "active" | "cancelled" | "expired";
  current_period_start: string | null;
  current_period_end: string | null;
  external_subscription_id: string | null;
  created_at: string;
}

export interface Document {
  id: string;
  user_id: string;
  original_filename: string;
  file_type: string;
  file_size: number;
  r2_key: string;
  thumbnail_r2_key: string | null;
  status: "pending_upload" | "uploaded" | "processing" | "pending_review" | "approved" | "failed" | "deleted";
  retry_count: number;
  error_message: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Extraction {
  id: string;
  document_id: string;
  ai_result_json: string | null;
  vendor_name: string | null;
  vendor_name_confidence: number | null;
  document_date: string | null;
  document_date_confidence: number | null;
  document_type: "receipt" | "invoice" | "bank_statement" | "delivery_note" | "other" | null;
  document_type_confidence: number | null;
  document_number: string | null;
  document_number_confidence: number | null;
  currency: string | null;
  currency_confidence: number | null;
  subtotal: number | null;
  subtotal_confidence: number | null;
  tax_amount: number | null;
  tax_amount_confidence: number | null;
  total_amount: number | null;
  total_amount_confidence: number | null;
  payment_method: string | null;
  payment_method_confidence: number | null;
  notes: string | null;
  language_detected: string | null;
  low_confidence_areas_json: string | null; // serialized JSON array
  is_manually_reviewed: number; // SQLite INTEGER (0 or 1)
  reviewed_at: string | null;
  reviewed_by: string | null;
  processing_started_at: string | null;
  processing_completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LineItem {
  id: string;
  extraction_id: string;
  name: string;
  description: string | null;
  quantity: number | null;
  unit: string | null;
  unit_price: number | null;
  total: number | null;
  confidence: number | null;
  sort_order: number;
}

export interface UsageTracking {
  id: string;
  user_id: string;
  period: string; // 'YYYY-MM'
  documents_processed: number;
  storage_used_bytes: number;
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  document_id: string | null;
  action: string;
  metadata_json: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export type DocumentWithExtraction = Document & {
  extraction: Extraction | null;
};

export interface JwtPayload {
  sub: string; // userId
  email: string;
  plan: "free" | "pro" | "business";
  exp: number;
  iat?: number;
}
