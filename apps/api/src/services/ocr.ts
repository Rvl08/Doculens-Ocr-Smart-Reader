import { Env } from "../types";

export const OCR_SYSTEM_PROMPT = `You are an expert Document AI assistant specialized in OCR and intelligent data extraction.
Your task is to analyze the provided receipt or invoice image and extract all relevant information into a precise JSON structure.

You must follow these rules strictly:
1. Return ONLY a valid JSON object. Do NOT wrap your output in markdown formatting (like \`\`\`json ... \`\`\`) unless specifically asked, but be prepared for it.
2. Standardize fields:
   - "document_date": Extract in ISO 8601 format (YYYY-MM-DD). If unclear, output null.
   - "currency": Standardized ISO 4217 code (e.g., "USD", "EUR", "IDR").
   - "document_type": Must be one of: "receipt", "invoice", "bank_statement", "delivery_note", "other".
   - Confidence fields: Assign a float confidence score between 0.00 and 1.00 for every extracted data field.
3. For "line_items", extract each item row. For each line item:
   - "name": Concise name of the item.
   - "description": Additional details if available.
   - "quantity": Number of units (float or int).
   - "unit": Unit of measurement (e.g., "pcs", "kg").
   - "unit_price": Cost per single unit.
   - "total": The line total price.
   - "confidence": Float between 0.00 and 1.00.
4. "low_confidence_areas": List the field names (e.g., "document_number", "total_amount") where extraction confidence is lower than 0.7.

Schema definition:
{
  "vendor_name": string | null,
  "vendor_name_confidence": number,
  "document_date": string | null,
  "document_date_confidence": number,
  "document_type": string | null,
  "document_type_confidence": number,
  "document_number": string | null,
  "document_number_confidence": number,
  "currency": string | null,
  "currency_confidence": number,
  "subtotal": number | null,
  "subtotal_confidence": number,
  "tax_amount": number | null,
  "tax_amount_confidence": number,
  "total_amount": number | null,
  "total_amount_confidence": number,
  "payment_method": string | null,
  "payment_method_confidence": number,
  "notes": string | null,
  "language_detected": string | null,
  "low_confidence_areas": string[],
  "line_items": [
    {
      "name": string,
      "description": string | null,
      "quantity": number | null,
      "unit": string | null,
      "unit_price": number | null,
      "total": number | null,
      "confidence": number
    }
  ]
}`;

export interface OcrLineItem {
  name: string;
  description: string | null;
  quantity: number | null;
  unit: string | null;
  unit_price: number | null;
  total: number | null;
  confidence: number;
}

export interface OcrResult {
  vendor_name: string | null;
  vendor_name_confidence: number;
  document_date: string | null;
  document_date_confidence: number;
  document_type: "receipt" | "invoice" | "bank_statement" | "delivery_note" | "other" | null;
  document_type_confidence: number;
  document_number: string | null;
  document_number_confidence: number;
  currency: string | null;
  currency_confidence: number;
  subtotal: number | null;
  subtotal_confidence: number;
  tax_amount: number | null;
  tax_amount_confidence: number;
  total_amount: number | null;
  total_amount_confidence: number;
  payment_method: string | null;
  payment_method_confidence: number;
  notes: string | null;
  language_detected: string | null;
  low_confidence_areas: string[];
  line_items: OcrLineItem[];
}

/**
 * Calls the OCR Vision LLM service to extract structured information from a document image.
 */
export async function extractDocumentData(
  env: Env,
  base64: string,
  mimeType: string
): Promise<OcrResult> {
  const url = `${env.OCR_BASE_URL}/chat/completions`;

  const payload = {
    model: env.OCR_MODEL_NAME,
    messages: [
      {
        role: "system",
        content: OCR_SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Extract all invoice/receipt details from this document image.",
          },
          {
            type: "image_url",
            image_url: {
              url: `data:${mimeType};base64,${base64}`,
            },
          },
        ],
      },
    ],
    temperature: 0,
    response_format: { type: "json_object" },
  };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${env.OCR_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`OCR API returned status ${response.status}: ${response.statusText}`);
  }

  const responseData = await response.json<{ choices?: Array<{ message?: { content?: string } }> }>();
  const rawContent = responseData?.choices?.[0]?.message?.content;

  if (rawContent === undefined || rawContent === null || rawContent.trim() === "") {
    throw new Error("OCR API returned empty response content");
  }

  // Strip markdown formatting if the model returned it (e.g. ```json ... ```)
  let cleanJson = rawContent.trim();
  if (cleanJson.startsWith("```")) {
    cleanJson = cleanJson.replace(/^```[a-zA-Z]*\s*/, "");
    cleanJson = cleanJson.replace(/\s*```$/, "");
  }

  try {
    const parsedData = JSON.parse(cleanJson);
    return parsedData as OcrResult;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to parse OCR response JSON: ${msg}`);
  }
}
