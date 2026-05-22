import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { ExportCsvSchema } from "@doculens/shared";
import { Env, Variables } from "../types";
import { Document } from "@doculens/shared";
import { getExtractionByDocumentId, insertAuditLog } from "../db/queries";
import { authMiddleware } from "../middleware/auth";
import { generateCsv } from "../services/export";
import { AppError } from "../errors";

export const exportRouter = new Hono<{ Bindings: Env; Variables: Variables }>();

// All export routes require authentication
exportRouter.use("*", authMiddleware());

/**
 * POST /api/export/csv
 * Exports document extraction data as a CSV download.
 */
exportRouter.post(
  "/csv",
  zValidator("json", ExportCsvSchema, (result, c) => {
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
    const body = c.req.valid("json");

    if (!userId) {
      throw new AppError("UNAUTHORIZED", "User session not active", 401);
    }

    const { document_ids, filters } = body;
    let documents: Document[] = [];

    // 1. Fetch matching documents from D1 database
    if (document_ids && document_ids.length > 0) {
      // Build dynamic parameterized query for selected IDs
      const placeholders = document_ids.map(() => "?").join(", ");
      const sql = `SELECT * FROM documents WHERE user_id = ? AND id IN (${placeholders}) AND deleted_at IS NULL`;
      const params = [userId, ...document_ids];

      const { results } = await db.prepare(sql).bind(...params).all<Document>();
      documents = results ?? [];
    } else {
      // Build dynamic query for filters
      let sql = "SELECT * FROM documents WHERE user_id = ? AND deleted_at IS NULL";
      const params: (string | number)[] = [userId];

      if (filters) {
        if (filters.status) {
          sql += " AND status = ?";
          params.push(filters.status);
        } else {
          // Default to approved documents
          sql += " AND status = ?";
          params.push("approved");
        }

        if (filters.date_from) {
          sql += " AND created_at >= ?";
          params.push(filters.date_from);
        }

        if (filters.date_to) {
          sql += " AND created_at <= ?";
          params.push(filters.date_to);
        }

        if (filters.search) {
          sql += " AND original_filename LIKE ?";
          params.push(`%${filters.search}%`);
        }
      } else {
        // Default to exporting approved documents if no filters object provided
        sql += " AND status = ?";
        params.push("approved");
      }

      sql += " ORDER BY created_at DESC";

      const { results } = await db.prepare(sql).bind(...params).all<Document>();
      documents = results ?? [];
    }

    // 2. Fetch nested extraction record for each document
    const documentsWithExtractions = await Promise.all(
      documents.map(async (doc) => {
        const extraction = await getExtractionByDocumentId(db, doc.id);
        return {
          ...doc,
          extraction,
        };
      })
    );

    // 3. Generate CSV string
    const csvContent = generateCsv(documentsWithExtractions);

    // 4. Create audit log record
    const auditId = crypto.randomUUID();
    await insertAuditLog(db, {
      id: auditId,
      user_id: userId,
      document_id: null,
      action: "export",
      metadata_json: JSON.stringify({
        format: "csv",
        record_count: documents.length,
        selected_ids_count: document_ids?.length ?? 0,
      }),
      ip_address: c.req.header("CF-Connecting-IP") || null,
      user_agent: c.req.header("User-Agent") || null,
    });

    // 5. Build and return CSV file response attachment
    const currentDateStr = new Date().toISOString().substring(0, 10);
    const filename = `doculens-export-${currentDateStr}.csv`;

    return c.body(csvContent, 200, {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    });
  }
);
