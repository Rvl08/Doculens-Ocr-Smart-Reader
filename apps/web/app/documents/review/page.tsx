"use client";

import React, { Suspense } from "react";
import DocumentReviewClient from "../[id]/DocumentReviewClient";

export default function DocumentReviewPage() {
  return (
    <Suspense fallback={null}>
      <DocumentReviewClient />
    </Suspense>
  );
}
