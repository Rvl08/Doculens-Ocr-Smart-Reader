import { User, Document, Extraction, UsageTracking, AuditLog, LineItem } from "@doculens/shared";

/**
 * Fetch user by their email address.
 */
export async function getUserByEmail(db: D1Database, email: string): Promise<User | null> {
  const { results } = await db
    .prepare("SELECT * FROM users WHERE email = ?")
    .bind(email)
    .all<User>();
  return results[0] || null;
}

/**
 * Fetch user by their user ID.
 */
export async function getUserById(db: D1Database, id: string): Promise<User | null> {
  const { results } = await db
    .prepare("SELECT * FROM users WHERE id = ?")
    .bind(id)
    .all<User>();
  return results[0] || null;
}

/**
 * Insert a new user record.
 */
export async function insertUser(
  db: D1Database,
  data: Omit<User, "email_verified" | "created_at" | "updated_at"> & {
    email_verified?: number;
    created_at?: string;
    updated_at?: string;
  }
): Promise<void> {
  await db
    .prepare(
      "INSERT INTO users (id, email, name, avatar_url, password_hash, plan, email_verified) VALUES (?, ?, ?, ?, ?, ?, ?)"
    )
    .bind(
      data.id,
      data.email,
      data.name ?? null,
      data.avatar_url ?? null,
      data.password_hash ?? null,
      data.plan ?? "free",
      data.email_verified ?? 0
    )
    .run();
}

/**
 * Fetch a single document by ID and owner's user ID. Excludes soft-deleted documents.
 */
export async function getDocumentById(
  db: D1Database,
  id: string,
  userId: string
): Promise<Document | null> {
  const { results } = await db
    .prepare("SELECT * FROM documents WHERE id = ? AND user_id = ? AND deleted_at IS NULL")
    .bind(id, userId)
    .all<Document>();
  return results[0] || null;
}

/**
 * List documents belonging to a user with pagination and optional filters. Excludes soft-deleted.
 */
export async function listDocuments(
  db: D1Database,
  userId: string,
  filters: {
    status?: string;
    date_from?: string;
    date_to?: string;
    vendor_name?: string;
    search?: string;
  },
  pagination: {
    page: number;
    limit: number;
  }
): Promise<{ results: Document[]; total: number }> {
  const params: (string | number)[] = [userId];
  let countSql = "SELECT COUNT(*) as count FROM documents WHERE user_id = ? AND deleted_at IS NULL";
  let selectSql = "SELECT * FROM documents WHERE user_id = ? AND deleted_at IS NULL";
  let filterSql = "";

  if (filters.status) {
    filterSql += " AND status = ?";
    params.push(filters.status);
  }

  if (filters.date_from) {
    filterSql += " AND created_at >= ?";
    params.push(filters.date_from);
  }

  if (filters.date_to) {
    filterSql += " AND created_at <= ?";
    params.push(filters.date_to);
  }

  if (filters.vendor_name) {
    filterSql += " AND id IN (SELECT document_id FROM extractions WHERE vendor_name LIKE ?)";
    params.push(`%${filters.vendor_name}%`);
  }

  if (filters.search) {
    filterSql += " AND original_filename LIKE ?";
    params.push(`%${filters.search}%`);
  }

  // Calculate total count matching filters
  const countStmt = db.prepare(countSql + filterSql).bind(...params);
  const countResult = await countStmt.first<{ count: number }>();
  const total = countResult?.count ?? 0;

  // Add sorting and pagination constraints
  const paginationSql = " ORDER BY created_at DESC LIMIT ? OFFSET ?";
  const offset = (pagination.page - 1) * pagination.limit;
  const selectParams = [...params, pagination.limit, offset];

  const selectStmt = db.prepare(selectSql + filterSql + paginationSql).bind(...selectParams);
  const { results } = await selectStmt.all<Document>();

  return {
    results: results ?? [],
    total
  };
}

/**
 * Insert a new document record.
 */
export async function insertDocument(
  db: D1Database,
  data: Omit<Document, "created_at" | "updated_at" | "deleted_at" | "retry_count" | "error_message" | "thumbnail_r2_key"> & {
    thumbnail_r2_key?: string | null;
    retry_count?: number;
    error_message?: string | null;
  }
): Promise<void> {
  await db
    .prepare(
      "INSERT INTO documents (id, user_id, original_filename, file_type, file_size, r2_key, thumbnail_r2_key, status, retry_count, error_message) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    )
    .bind(
      data.id,
      data.user_id,
      data.original_filename,
      data.file_type,
      data.file_size,
      data.r2_key,
      data.thumbnail_r2_key ?? null,
      data.status ?? "pending_upload",
      data.retry_count ?? 0,
      data.error_message ?? null
    )
    .run();
}

/**
 * Update document status.
 */
export async function updateDocumentStatus(
  db: D1Database,
  id: string,
  status: Document["status"]
): Promise<void> {
  await db
    .prepare("UPDATE documents SET status = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(status, id)
    .run();
}

/**
 * Fetch OCR extraction data by document ID.
 */
export async function getExtractionByDocumentId(
  db: D1Database,
  documentId: string
): Promise<Extraction | null> {
  const { results } = await db
    .prepare("SELECT * FROM extractions WHERE document_id = ?")
    .bind(documentId)
    .all<Extraction>();
  return results[0] || null;
}

/**
 * Insert an initial or fully completed extraction record.
 */
export async function insertExtraction(
  db: D1Database,
  data: Partial<Extraction> & { id: string; document_id: string }
): Promise<void> {
  const cols = [
    "id",
    "document_id",
    "ai_result_json",
    "vendor_name",
    "vendor_name_confidence",
    "document_date",
    "document_date_confidence",
    "document_type",
    "document_type_confidence",
    "document_number",
    "document_number_confidence",
    "currency",
    "currency_confidence",
    "subtotal",
    "subtotal_confidence",
    "tax_amount",
    "tax_amount_confidence",
    "total_amount",
    "total_amount_confidence",
    "payment_method",
    "payment_method_confidence",
    "notes",
    "language_detected",
    "low_confidence_areas_json",
    "is_manually_reviewed",
    "reviewed_at",
    "reviewed_by",
    "processing_started_at",
    "processing_completed_at"
  ];

  const placeholders = cols.map(() => "?").join(", ");
  const sql = `INSERT INTO extractions (${cols.join(", ")}) VALUES (${placeholders})`;

  const vals = cols.map((col) => {
    const val = (data as any)[col];
    return val === undefined ? null : val;
  });

  await db.prepare(sql).bind(...vals).run();
}

const EXTRACTION_ALLOWED_COLUMNS = new Set([
  "vendor_name", "vendor_name_confidence",
  "document_date", "document_date_confidence",
  "document_type", "document_type_confidence",
  "document_number", "document_number_confidence",
  "currency", "currency_confidence",
  "subtotal", "subtotal_confidence",
  "tax_amount", "tax_amount_confidence",
  "total_amount", "total_amount_confidence",
  "payment_method", "payment_method_confidence",
  "notes", "language_detected",
  "low_confidence_areas_json", "ai_result_json",
  "is_manually_reviewed", "reviewed_by", "reviewed_at",
  "processing_started_at", "processing_completed_at",
]);

/**
 * Perform manual or programmatic updates to an extraction record.
 */
export async function updateExtraction(
  db: D1Database,
  id: string,
  data: Partial<Omit<Extraction, "id" | "document_id" | "created_at">>
): Promise<void> {
  const entries = Object.entries(data).filter(([key]) => EXTRACTION_ALLOWED_COLUMNS.has(key));
  if (entries.length === 0) {
    return;
  }

  const sets = entries.map(([key]) => `${key} = ?`);
  const values = entries.map(([, val]) => val === undefined ? null : val as string | number | null);

  sets.push("updated_at = datetime('now')");

  const sql = `UPDATE extractions SET ${sets.join(", ")} WHERE id = ?`;
  const params = [...values, id];

  await db.prepare(sql).bind(...params).run();
}

/**
 * Fetch monthly usage tracking.
 */
export async function getUsage(
  db: D1Database,
  userId: string,
  period: string
): Promise<UsageTracking | null> {
  const { results } = await db
    .prepare("SELECT * FROM usage_tracking WHERE user_id = ? AND period = ?")
    .bind(userId, period)
    .all<UsageTracking>();
  return results[0] || null;
}

/**
 * Atomically increment monthly usage tracking (UPSERT).
 */
export async function incrementUsage(
  db: D1Database,
  userId: string,
  period: string
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO usage_tracking (id, user_id, period, documents_processed)
       VALUES (lower(hex(randomblob(16))), ?, ?, 1)
       ON CONFLICT(user_id, period) DO UPDATE SET documents_processed = documents_processed + 1`
    )
    .bind(userId, period)
    .run();
}

/**
 * Insert a new audit log record.
 */
export async function insertAuditLog(
  db: D1Database,
  data: Omit<AuditLog, "created_at"> & { created_at?: string }
): Promise<void> {
  await db
    .prepare(
      "INSERT INTO audit_logs (id, user_id, document_id, action, metadata_json, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)"
    )
    .bind(
      data.id,
      data.user_id ?? null,
      data.document_id ?? null,
      data.action,
      data.metadata_json ?? null,
      data.ip_address ?? null,
      data.user_agent ?? null
    )
    .run();
}

const USER_ALLOWED_COLUMNS = new Set(["name", "avatar_url", "plan", "email", "password_hash", "email_verified"]);

/**
 * Update existing user fields.
 */
export async function updateUser(
  db: D1Database,
  id: string,
  data: Partial<Omit<User, "id" | "created_at">>
): Promise<void> {
  const entries = Object.entries(data).filter(([key]) => USER_ALLOWED_COLUMNS.has(key));
  if (entries.length === 0) {
    return;
  }

  const sets = entries.map(([key]) => `${key} = ?`);
  const values = entries.map(([, val]) => val === undefined ? null : val as string | number | null);

  sets.push("updated_at = datetime('now')");

  const sql = `UPDATE users SET ${sets.join(", ")} WHERE id = ?`;
  const params = [...values, id];

  await db.prepare(sql).bind(...params).run();
}

/**
 * Fetch line items for a given extraction.
 */
export async function getLineItemsByExtractionId(
  db: D1Database,
  extractionId: string
): Promise<LineItem[]> {
  const { results } = await db
    .prepare("SELECT * FROM line_items WHERE extraction_id = ? ORDER BY sort_order ASC")
    .bind(extractionId)
    .all<LineItem>();
  return results ?? [];
}

/**
 * Delete all line items associated with an extraction.
 */
export async function deleteLineItemsByExtractionId(
  db: D1Database,
  extractionId: string
): Promise<void> {
  await db
    .prepare("DELETE FROM line_items WHERE extraction_id = ?")
    .bind(extractionId)
    .run();
}

/**
 * Insert a line item record.
 */
export async function insertLineItem(
  db: D1Database,
  data: Omit<LineItem, "id"> & { id?: string }
): Promise<void> {
  const id = data.id || crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO line_items (id, extraction_id, name, description, quantity, unit, unit_price, total, confidence, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      data.extraction_id,
      data.name,
      data.description ?? null,
      data.quantity ?? null,
      data.unit ?? null,
      data.unit_price ?? null,
      data.total ?? null,
      data.confidence ?? null,
      data.sort_order ?? 0
    )
    .run();
}

