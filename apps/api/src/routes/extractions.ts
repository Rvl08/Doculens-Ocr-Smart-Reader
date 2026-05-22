import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { ExtractionUpdateSchema } from "@doculens/shared";
import { Env, Variables } from "../types";
import {
  getDocumentById,
  getExtractionByDocumentId,
  getLineItemsByExtractionId,
  deleteLineItemsByExtractionId,
  insertLineItem,
  updateExtraction,
  updateDocumentStatus,
  insertAuditLog,
} from "../db/queries";
import { authMiddleware } from "../middleware/auth";
import { AppError, Errors } from "../errors";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const extractionsRouter = new Hono<{ Bindings: Env; Variables: Variables }>();

extractionsRouter.use("*", authMiddleware());

/**
 * GET /api/documents/:id/extraction
 * Fetches the extraction details for a document joined with its line items.
 */
extractionsRouter.get("/:id/extraction", async (c) => {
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
  if (!extraction) {
    throw Errors.notFound("Extraction details not found for this document.", "EXTRACTION_NOT_FOUND");
  }

  const lineItems = await getLineItemsByExtractionId(db, extraction.id);

  return c.json(
    {
      success: true,
      data: { ...extraction, line_items: lineItems },
    },
    200
  );
});

/**
 * PUT /api/documents/:id/extraction
 * Performs manual updates to extraction fields and replaces line items.
 */
extractionsRouter.put(
  "/:id/extraction",
  zValidator("json", ExtractionUpdateSchema, (result, c) => {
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
    const id = c.req.param("id");
    const body = c.req.valid("json");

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
    if (!extraction) {
      throw Errors.notFound("Extraction details not found for this document.", "EXTRACTION_NOT_FOUND");
    }

    const { line_items, ...extractionFields } = body;

    const updatedFields: Record<string, string | number | null> = {
      ...extractionFields,
      is_manually_reviewed: 1,
      reviewed_by: userId,
      reviewed_at: new Date().toISOString(),
    };

    await updateExtraction(db, extraction.id, updatedFields);

    if (line_items) {
      await deleteLineItemsByExtractionId(db, extraction.id);
      let order = 0;
      for (const item of line_items) {
        await insertLineItem(db, {
          extraction_id: extraction.id,
          name: item.name,
          description: item.description ?? null,
          quantity: item.quantity ?? null,
          unit: item.unit ?? null,
          unit_price: item.unit_price ?? null,
          total: item.total ?? null,
          confidence: item.confidence ?? 1.0,
          sort_order: item.sort_order ?? order++,
        });
      }
    }

    await insertAuditLog(db, {
      id: crypto.randomUUID(),
      user_id: userId,
      document_id: id,
      action: "reviewed",
      metadata_json: JSON.stringify({ filename: doc.original_filename }),
      ip_address: c.req.header("CF-Connecting-IP") || null,
      user_agent: c.req.header("User-Agent") || null,
    });

    const updatedExtraction = await getExtractionByDocumentId(db, id);
    const updatedLineItems = await getLineItemsByExtractionId(db, extraction.id);

    return c.json(
      {
        success: true,
        data: { ...updatedExtraction, line_items: updatedLineItems },
      },
      200
    );
  }
);

/**
 * POST /api/documents/:id/approve
 * Approves a document and marks the extraction as manually reviewed.
 */
extractionsRouter.post("/:id/approve", async (c) => {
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

  await updateDocumentStatus(db, id, "approved");

  const extraction = await getExtractionByDocumentId(db, id);
  if (extraction) {
    await updateExtraction(db, extraction.id, {
      is_manually_reviewed: 1,
      reviewed_by: userId,
      reviewed_at: new Date().toISOString(),
    });
  }

  await insertAuditLog(db, {
    id: crypto.randomUUID(),
    user_id: userId,
    document_id: id,
    action: "approved",
    metadata_json: JSON.stringify({ filename: doc.original_filename }),
    ip_address: c.req.header("CF-Connecting-IP") || null,
    user_agent: c.req.header("User-Agent") || null,
  });

  return c.json({ success: true, data: { status: "approved" } }, 200);
});
