import { DocumentWithExtraction } from "@doculens/shared";

/**
 * Generates an Excel-compatible CSV string from a collection of documents with extractions.
 */
export function generateCsv(documents: DocumentWithExtraction[]): string {
  const headers = [
    "vendor_name",
    "document_date",
    "document_type",
    "document_number",
    "currency",
    "subtotal",
    "tax_amount",
    "total_amount",
    "payment_method",
    "status",
    "upload_date",
  ];

  // Helper to escape values containing commas, quotes, or newlines
  const escapeValue = (val: any): string => {
    if (val === undefined || val === null) {
      return "";
    }
    const str = String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = [headers.join(",")];

  for (const doc of documents) {
    const ext = doc.extraction;
    const row = [
      escapeValue(ext?.vendor_name),
      escapeValue(ext?.document_date),
      escapeValue(ext?.document_type),
      escapeValue(ext?.document_number),
      escapeValue(ext?.currency),
      escapeValue(ext?.subtotal),
      escapeValue(ext?.tax_amount),
      escapeValue(ext?.total_amount),
      escapeValue(ext?.payment_method),
      escapeValue(doc.status),
      escapeValue(doc.created_at),
    ];
    rows.push(row.join(","));
  }

  // Prepend UTF-8 BOM (\uFEFF) for Excel compatibility and join with newlines
  return "\uFEFF" + rows.join("\n") + "\n";
}
