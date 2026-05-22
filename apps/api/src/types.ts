export interface OcrQueueMessage {
  documentId: string;
  r2Key: string;
  userId: string;
  fileType: string;
}

export interface Env {
  // Bindings
  DB: D1Database;
  BUCKET: R2Bucket;
  KV: KVNamespace;
  OCR_QUEUE: Queue<OcrQueueMessage>;

  // Non-secret variables (vars)
  ENVIRONMENT: string;
  CORS_ORIGIN: string;

  // Secrets (set via wrangler secret put)
  JWT_SECRET: string;
  OCR_BASE_URL: string;
  OCR_MODEL_NAME: string;
  OCR_API_KEY: string;
  OCR_PROVIDER: string;
  RESEND_API_KEY: string;
  TURNSTILE_SECRET_KEY: string;

  // Non-secret vars (set in wrangler.toml [vars])
  APP_URL: string;
  RESEND_FROM_EMAIL: string;
  EMAIL_VERIFICATION_REQUIRED: string;
}

export interface Variables {
  userId?: string;
  userPlan?: "free" | "pro" | "business";
}
