import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { PresignSchema, ConfirmSchema, DocumentListQuerySchema } from "@doculens/shared";
import { Env, Variables } from "../types";
import {
  getUsage,
  insertDocument,
  getDocumentById,
  updateDocumentStatus,
  incrementUsage,
  insertAuditLog,
  listDocuments,
  getExtractionByDocumentId,
} from "../db/queries";
import { authMiddleware } from "../middleware/auth";
import { rateLimit } from "../middleware/rateLimit";
import { AppError, Errors } from "../errors";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const documentsRouter = new Hono<{ Bindings: Env; Variables: Variables }>();

documentsRouter.use("*", authMiddleware());

/**
 * POST /api/documents/presign
 * Evaluates monthly quota, creates a D1 record, and returns a Worker-proxied upload URL.
 */
documentsRouter.post(
  "/presign",
  rateLimit(20, 60),
  zValidator("json", PresignSchema, (result, c) => {
    if (!result.success) {
      return c.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: result.error.errors[0]?.message || "Validation failed",
            details: result.error.errors,
          },
        },
        422
      );
    }
  }),
  async (c) => {
    const userId = c.get("userId");
    const plan = c.get("userPlan") || "free";
    const db = c.env.DB;
    const { filename, fileType, fileSize } = c.req.valid("json");

    if (!userId) {
      throw Errors.unauthorized("User session not active");
    }

    const period = new Date().toISOString().substring(0, 7);
    const usage = await getUsage(db, userId, period);
    const documentsUsed = usage ? usage.documents_processed : 0;

    let limit = 10;
    if (plan === "pro") limit = 200;
    else if (plan === "business") limit = Infinity;

    if (documentsUsed >= limit) {
      throw new AppError(
        "LIMIT_EXCEEDED",
        "Monthly document upload limit has been reached on your current plan.",
        429
      );
    }

    const documentId = crypto.randomUUID();
    const parts = filename.split(".");
    const ext = parts.length > 1 ? parts.pop()?.toLowerCase() : "bin";
    const r2Key = `${userId}/${documentId}/original.${ext}`;

    await insertDocument(db, {
      id: documentId,
      user_id: userId,
      original_filename: filename,
      file_type: fileType,
      file_size: fileSize,
      r2_key: r2Key,
      status: "pending_upload",
    });

    // Return a Worker-proxied upload URL instead of a direct R2 presigned URL.
    // The client sends the raw file body via PUT to this endpoint.
    const uploadUrl = `/api/documents/${documentId}/upload`;

    return c.json(
      {
        success: true,
        data: {
          documentId,
          presignedUrl: uploadUrl,
          r2Key,
        },
      },
      200
    );
  }
);

/**
 * PUT /api/documents/:id/upload
 * Receives the raw file body from the client and stores it in R2.
 * This replaces the direct R2 presigned-URL upload flow.
 */
documentsRouter.put("/:id/upload", async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;
  const id = c.req.param("id");

  if (!userId) {
    throw Errors.unauthorized("User session not active");
  }

  if (!UUID_REGEX.test(id)) {
    throw new AppError("VALIDATION_ERROR", "Invalid document ID format.", 422);
  }

  const doc = await getDocumentById(db, id, userId);
  if (!doc) {
    throw Errors.notFound("Document not found or access denied.", "DOCUMENT_NOT_FOUND");
  }

  if (doc.status !== "pending_upload") {
    throw new AppError("INVALID_STATUS", "Document is not awaiting upload.", 400);
  }

  const contentType = c.req.header("Content-Type") || doc.file_type;
  const body = c.req.raw.body;

  if (!body) {
    throw new AppError("MISSING_BODY", "Request body is empty.", 400);
  }

  await c.env.BUCKET.put(doc.r2_key, body, {
    httpMetadata: { contentType },
  });

  return c.json({ success: true, data: { uploaded: true } }, 200);
});

/**
 * POST /api/documents/confirm
 * Transitions document status to uploaded, publishes to queue, and tracks usage.
 */
documentsRouter.post(
  "/confirm",
  zValidator("json", ConfirmSchema, (result, c) => {
    if (!result.success) {
      return c.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: result.error.errors[0]?.message || "Validation failed",
            details: result.error.errors,
          },
        },
        422
      );
    }
  }),
  async (c) => {
    const userId = c.get("userId");
    const db = c.env.DB;
    const queue = c.env.OCR_QUEUE;
    const { documentId } = c.req.valid("json");

    if (!userId) {
      throw Errors.unauthorized("User session not active");
    }

    const doc = await getDocumentById(db, documentId, userId);
    if (!doc) {
      throw Errors.notFound("Document not found or access denied.", "DOCUMENT_NOT_FOUND");
    }

    if (doc.status !== "pending_upload") {
      throw new AppError("INVALID_STATUS", "Document is not in pending_upload state.", 400);
    }

    const period = new Date().toISOString().substring(0, 7);
    await updateDocumentStatus(db, documentId, "uploaded");
    await incrementUsage(db, userId, period);

    await queue.send({
      documentId,
      r2Key: doc.r2_key,
      userId,
      fileType: doc.file_type,
    });

    await insertAuditLog(db, {
      id: crypto.randomUUID(),
      user_id: userId,
      document_id: documentId,
      action: "upload",
      metadata_json: JSON.stringify({ filename: doc.original_filename }),
      ip_address: c.req.header("CF-Connecting-IP") || null,
      user_agent: c.req.header("User-Agent") || null,
    });

    return c.json(
      {
        success: true,
        data: { documentId, status: "processing" },
      },
      200
    );
  }
);

/**
 * GET /api/documents
 * Lists user documents with filters, pagination, and integrated extractions.
 */
documentsRouter.get("/", async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;

  if (!userId) {
    throw Errors.unauthorized("User session not active");
  }

  const queryParams = c.req.query();
  const parsedQuery = DocumentListQuerySchema.safeParse(queryParams);

  if (!parsedQuery.success) {
    throw new AppError(
      "INVALID_QUERY",
      parsedQuery.error.errors[0]?.message || "Invalid search query parameters.",
      400
    );
  }

  const { page, limit, status, date_from, date_to, vendor_name, search } = parsedQuery.data;

  const filters: {
    status?: string;
    date_from?: string;
    date_to?: string;
    vendor_name?: string;
    search?: string;
  } = {};

  if (status) filters.status = status;
  if (date_from) filters.date_from = date_from;
  if (date_to) filters.date_to = date_to;
  if (vendor_name) filters.vendor_name = vendor_name;
  if (search) filters.search = search;

  const { results, total } = await listDocuments(db, userId, filters, { page, limit });

  const documentsWithExtractions = await Promise.all(
    results.map(async (doc) => {
      const extraction = await getExtractionByDocumentId(db, doc.id);
      return { ...doc, extraction };
    })
  );

  return c.json(
    {
      success: true,
      data: {
        results: documentsWithExtractions,
        meta: {
          page,
          limit,
          total,
          total_pages: Math.ceil(total / limit),
        },
      },
    },
    200
  );
});

/**
 * GET /api/documents/:id
 * Fetches a single document record joined with its extraction information.
 */
documentsRouter.get("/:id", async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;
  const id = c.req.param("id");

  if (!userId) {
    throw Errors.unauthorized("User session not active");
  }

  if (!UUID_REGEX.test(id)) {
    throw new AppError("VALIDATION_ERROR", "Invalid document ID format.", 422);
  }

  const doc = await getDocumentById(db, id, userId);
  if (!doc) {
    throw Errors.notFound("Document not found or access denied.", "DOCUMENT_NOT_FOUND");
  }

  const extraction = await getExtractionByDocumentId(db, id);

  return c.json({ success: true, data: { ...doc, extraction } }, 200);
});

/**
 * GET /api/documents/:id/file
 * Streams the original document file directly from R2 to the client.
 */
documentsRouter.get("/:id/file", async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;
  const id = c.req.param("id");

  if (!userId) {
    throw Errors.unauthorized("User session not active");
  }

  if (!UUID_REGEX.test(id)) {
    throw new AppError("VALIDATION_ERROR", "Invalid document ID format.", 422);
  }

  const doc = await getDocumentById(db, id, userId);
  if (!doc) {
    throw Errors.notFound("Document not found or access denied.", "DOCUMENT_NOT_FOUND");
  }

  const r2Object = await c.env.BUCKET.get(doc.r2_key);
  if (!r2Object) {
    throw Errors.notFound("File not found in storage.", "FILE_NOT_FOUND");
  }

  return new Response(r2Object.body, {
    headers: {
      "Content-Type": r2Object.httpMetadata?.contentType || doc.file_type || "application/octet-stream",
      "Content-Disposition": `inline; filename="${doc.original_filename}"`,
      "Cache-Control": "private, max-age=900",
    },
  });
});

/**
 * DELETE /api/documents/:id
 * Soft deletes a document, transitions state, and publishes audit log.
 */
documentsRouter.delete("/:id", async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;
  const id = c.req.param("id");

  if (!userId) {
    throw Errors.unauthorized("User session not active");
  }

  if (!UUID_REGEX.test(id)) {
    throw new AppError("VALIDATION_ERROR", "Invalid document ID format.", 422);
  }

  const doc = await getDocumentById(db, id, userId);
  if (!doc) {
    throw Errors.notFound("Document not found or access denied.", "DOCUMENT_NOT_FOUND");
  }

  await db
    .prepare(
      "UPDATE documents SET status = 'deleted', deleted_at = datetime('now'), updated_at = datetime('now') WHERE id = ?"
    )
    .bind(id)
    .run();

  await insertAuditLog(db, {
    id: crypto.randomUUID(),
    user_id: userId,
    document_id: id,
    action: "deleted",
    metadata_json: JSON.stringify({ filename: doc.original_filename }),
    ip_address: c.req.header("CF-Connecting-IP") || null,
    user_agent: c.req.header("User-Agent") || null,
  });

  return c.json({ success: true, data: { message: "Document deleted" } }, 200);
});

/**
 * POST /api/documents/:id/restore
 * Restores a soft deleted document back to uploaded state.
 */
documentsRouter.post("/:id/restore", async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;
  const id = c.req.param("id");

  if (!userId) {
    throw Errors.unauthorized("User session not active");
  }

  if (!UUID_REGEX.test(id)) {
    throw new AppError("VALIDATION_ERROR", "Invalid document ID format.", 422);
  }

  const { results } = await db
    .prepare("SELECT * FROM documents WHERE id = ? AND user_id = ?")
    .bind(id, userId)
    .all<{ id: string; original_filename: string; deleted_at: string | null }>();

  const doc = results[0];
  if (!doc) {
    throw Errors.notFound("Document not found or access denied.", "DOCUMENT_NOT_FOUND");
  }

  await db
    .prepare(
      "UPDATE documents SET status = 'uploaded', deleted_at = NULL, updated_at = datetime('now') WHERE id = ?"
    )
    .bind(id)
    .run();

  await insertAuditLog(db, {
    id: crypto.randomUUID(),
    user_id: userId,
    document_id: id,
    action: "restored",
    metadata_json: JSON.stringify({ filename: doc.original_filename }),
    ip_address: c.req.header("CF-Connecting-IP") || null,
    user_agent: c.req.header("User-Agent") || null,
  });

  return c.json({ success: true, data: { message: "Document restored" } }, 200);
});

/**
 * POST /api/documents/:id/retry
 * Reset parameters and re-publish failed extractions to async queue.
 */
documentsRouter.post("/:id/retry", async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;
  const queue = c.env.OCR_QUEUE;
  const id = c.req.param("id");

  if (!userId) {
    throw Errors.unauthorized("User session not active");
  }

  if (!UUID_REGEX.test(id)) {
    throw new AppError("VALIDATION_ERROR", "Invalid document ID format.", 422);
  }

  const doc = await getDocumentById(db, id, userId);
  if (!doc) {
    throw Errors.notFound("Document not found or access denied.", "DOCUMENT_NOT_FOUND");
  }

  if (doc.status !== "failed") {
    throw new AppError("INVALID_STATUS", "Only failed documents can be retried.", 400);
  }

  await db
    .prepare(
      "UPDATE documents SET status = 'uploaded', retry_count = 0, error_message = NULL, updated_at = datetime('now') WHERE id = ?"
    )
    .bind(id)
    .run();

  await queue.send({
    documentId: id,
    r2Key: doc.r2_key,
    userId,
    fileType: doc.file_type,
  });

  return c.json({ success: true, data: { status: "processing" } }, 200);
});
