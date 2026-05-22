-- ═══════════════════════════════════════
-- USERS
-- ═══════════════════════════════════════
CREATE TABLE users (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  email       TEXT UNIQUE NOT NULL,
  name        TEXT,
  avatar_url  TEXT,
  password_hash TEXT,           -- NULL if OAuth only
  email_verified INTEGER DEFAULT 0,
  plan        TEXT DEFAULT 'free'
              CHECK(plan IN ('free', 'pro', 'business')),
  created_at  TEXT DEFAULT (datetime('now')),
  updated_at  TEXT DEFAULT (datetime('now'))
);

-- ═══════════════════════════════════════
-- SESSIONS (audit only — active tokens in KV)
-- ═══════════════════════════════════════
CREATE TABLE sessions (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  TEXT NOT NULL,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- ═══════════════════════════════════════
-- SUBSCRIPTIONS
-- ═══════════════════════════════════════
CREATE TABLE subscriptions (
  id                     TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id                TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan                   TEXT NOT NULL,
  status                 TEXT DEFAULT 'active'
                         CHECK(status IN ('active', 'cancelled', 'expired')),
  current_period_start   TEXT,
  current_period_end     TEXT,
  external_subscription_id TEXT,   -- Stripe or payment gateway ID
  created_at             TEXT DEFAULT (datetime('now'))
);

-- ═══════════════════════════════════════
-- DOCUMENTS
-- ═══════════════════════════════════════
CREATE TABLE documents (
  id                TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original_filename TEXT NOT NULL,
  file_type         TEXT NOT NULL,       -- MIME type: 'image/jpeg', 'application/pdf'
  file_size         INTEGER NOT NULL,    -- bytes
  r2_key            TEXT NOT NULL UNIQUE,
  thumbnail_r2_key  TEXT,
  status            TEXT DEFAULT 'pending_upload'
                    CHECK(status IN (
                      'pending_upload', 'uploaded', 'processing',
                      'pending_review', 'approved', 'failed', 'deleted'
                    )),
  retry_count       INTEGER DEFAULT 0,
  error_message     TEXT,
  created_at        TEXT DEFAULT (datetime('now')),
  updated_at        TEXT DEFAULT (datetime('now')),
  deleted_at        TEXT               -- soft delete
);

-- ═══════════════════════════════════════
-- EXTRACTIONS
-- ═══════════════════════════════════════
CREATE TABLE extractions (
  id                           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  document_id                  TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,

  -- Raw AI output stored for audit
  ai_result_json               TEXT,

  -- Extracted + human-corrected fields
  vendor_name                  TEXT,
  vendor_name_confidence       REAL,
  document_date                TEXT,    -- ISO 8601: YYYY-MM-DD
  document_date_confidence     REAL,
  document_type                TEXT
                               CHECK(document_type IN (
                                 'receipt','invoice','bank_statement','delivery_note','other'
                               )),
  document_type_confidence     REAL,
  document_number              TEXT,
  document_number_confidence   REAL,
  currency                     TEXT DEFAULT 'IDR',
  currency_confidence          REAL,
  subtotal                     REAL,
  subtotal_confidence          REAL,
  tax_amount                   REAL,
  tax_amount_confidence        REAL,
  total_amount                 REAL,
  total_amount_confidence      REAL,
  payment_method               TEXT,
  payment_method_confidence    REAL,
  notes                        TEXT,
  language_detected            TEXT DEFAULT 'id',
  low_confidence_areas_json    TEXT,   -- JSON array of { description, reason }

  -- Review metadata
  is_manually_reviewed         INTEGER DEFAULT 0,
  reviewed_at                  TEXT,
  reviewed_by                  TEXT REFERENCES users(id),
  processing_started_at        TEXT,
  processing_completed_at      TEXT,

  created_at                   TEXT DEFAULT (datetime('now')),
  updated_at                   TEXT DEFAULT (datetime('now'))
);

-- ═══════════════════════════════════════
-- LINE ITEMS
-- ═══════════════════════════════════════
CREATE TABLE line_items (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  extraction_id TEXT NOT NULL REFERENCES extractions(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  description   TEXT,
  quantity      REAL DEFAULT 1,
  unit          TEXT,
  unit_price    REAL,
  total         REAL,
  confidence    REAL DEFAULT 1.0,
  sort_order    INTEGER DEFAULT 0
);

-- ═══════════════════════════════════════
-- USAGE TRACKING (plan limit enforcement)
-- ═══════════════════════════════════════
CREATE TABLE usage_tracking (
  id                    TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id               TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  period                TEXT NOT NULL,   -- 'YYYY-MM'
  documents_processed   INTEGER DEFAULT 0,
  storage_used_bytes    INTEGER DEFAULT 0,
  UNIQUE(user_id, period)
);

-- ═══════════════════════════════════════
-- AUDIT LOGS
-- ═══════════════════════════════════════
CREATE TABLE audit_logs (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id      TEXT REFERENCES users(id),
  document_id  TEXT REFERENCES documents(id),
  action       TEXT NOT NULL,
  -- actions: upload · ocr_started · ocr_completed · ocr_failed
  --          reviewed · approved · exported · deleted · restored
  metadata_json TEXT,
  ip_address   TEXT,
  user_agent   TEXT,
  created_at   TEXT DEFAULT (datetime('now'))
);

-- ═══════════════════════════════════════
-- INDEXES
-- ═══════════════════════════════════════
CREATE INDEX idx_documents_user_id       ON documents(user_id);
CREATE INDEX idx_documents_status        ON documents(status);
CREATE INDEX idx_documents_created_at    ON documents(created_at);
CREATE INDEX idx_documents_deleted_at    ON documents(deleted_at);
CREATE INDEX idx_extractions_document_id ON extractions(document_id);
CREATE INDEX idx_extractions_vendor_name ON extractions(vendor_name);
CREATE INDEX idx_extractions_doc_date    ON extractions(document_date);
CREATE INDEX idx_extractions_doc_type    ON extractions(document_type);
CREATE INDEX idx_line_items_extraction   ON line_items(extraction_id);
CREATE INDEX idx_usage_user_period       ON usage_tracking(user_id, period);
CREATE INDEX idx_audit_user_id          ON audit_logs(user_id);
CREATE INDEX idx_audit_document_id      ON audit_logs(document_id);
