import { Env, OcrQueueMessage } from "../types";
import { extractDocumentData } from "../services/ocr";
import { updateDocumentStatus, insertExtraction, insertLineItem } from "../db/queries";

/**
 * Converts an ArrayBuffer to a base64 encoded string.
 * This is designed to be highly memory efficient and fully compatible with CF Workers runtime.
 */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Queue Consumer for document OCR processing.
 * Processes a batch of queue messages, pulling images from R2 and extracting fields with LLM OCR.
 */
export async function ocrQueueConsumer(
  batch: MessageBatch<OcrQueueMessage>,
  env: Env
): Promise<void> {
  for (const message of batch.messages) {
    const { documentId, r2Key, userId, fileType } = message.body;

    try {
      // 1. Update status to processing
      await updateDocumentStatus(env.DB, documentId, "processing");

      // 2. Fetch the file from R2
      const r2Object = await env.BUCKET.get(r2Key);
      if (!r2Object) {
        throw new Error("Uploaded file was not found in storage bucket");
      }

      // 3. Convert file buffer to base64
      const arrayBuffer = await r2Object.arrayBuffer();
      const base64 = arrayBufferToBase64(arrayBuffer);

      // 4. Extract data using OCR LLM service
      const ocrResult = await extractDocumentData(env, base64, fileType);

      // 5. Generate extraction ID and insert into database
      const extractionId = crypto.randomUUID();
      const currentIsoTime = new Date().toISOString();

      await insertExtraction(env.DB, {
        id: extractionId,
        document_id: documentId,
        ai_result_json: JSON.stringify(ocrResult),
        vendor_name: ocrResult.vendor_name,
        vendor_name_confidence: ocrResult.vendor_name_confidence,
        document_date: ocrResult.document_date,
        document_date_confidence: ocrResult.document_date_confidence,
        document_type: ocrResult.document_type,
        document_type_confidence: ocrResult.document_type_confidence,
        document_number: ocrResult.document_number,
        document_number_confidence: ocrResult.document_number_confidence,
        currency: ocrResult.currency,
        currency_confidence: ocrResult.currency_confidence,
        subtotal: ocrResult.subtotal,
        subtotal_confidence: ocrResult.subtotal_confidence,
        tax_amount: ocrResult.tax_amount,
        tax_amount_confidence: ocrResult.tax_amount_confidence,
        total_amount: ocrResult.total_amount,
        total_amount_confidence: ocrResult.total_amount_confidence,
        payment_method: ocrResult.payment_method,
        payment_method_confidence: ocrResult.payment_method_confidence,
        notes: ocrResult.notes,
        language_detected: ocrResult.language_detected,
        low_confidence_areas_json: JSON.stringify(ocrResult.low_confidence_areas),
        is_manually_reviewed: 0,
        processing_started_at: currentIsoTime,
        processing_completed_at: currentIsoTime,
      });

      // 6. Insert all line items sequentially
      if (ocrResult.line_items && Array.isArray(ocrResult.line_items)) {
        for (let i = 0; i < ocrResult.line_items.length; i++) {
          const item = ocrResult.line_items[i];
          await insertLineItem(env.DB, {
            extraction_id: extractionId,
            name: item.name,
            description: item.description,
            quantity: item.quantity,
            unit: item.unit,
            unit_price: item.unit_price,
            total: item.total,
            confidence: item.confidence,
            sort_order: i,
          });
        }
      }

      // 7. Update status to pending_review and acknowledge queue message
      await updateDocumentStatus(env.DB, documentId, "pending_review");
      message.ack();

    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error(`Error processing OCR queue message for document ${documentId}:`, error);

      try {
        await env.DB
          .prepare("UPDATE documents SET status = ?, error_message = ?, updated_at = datetime('now') WHERE id = ?")
          .bind("failed", errMsg, documentId)
          .run();
      } catch (dbError) {
        console.error(`Failed to update document status to failed for ${documentId}:`, dbError);
      }

      // Trigger standard Queue retry
      message.retry();
    }
  }
}
