import React, { Suspense } from "react";
import DocumentReviewPageClient from "./DocumentReviewClient";

export function generateStaticParams() {
  return [{ id: "placeholder" }];
}

export default function DocumentReviewPage() {
  return (
    <Suspense fallback={null}>
      <DocumentReviewPageClient />
    </Suspense>
  );
}
