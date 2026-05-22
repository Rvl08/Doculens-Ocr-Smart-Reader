import React from "react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

export type EmptyStateVariant = "no-documents" | "no-results" | "all-processed" | "no-exports" | "failed";

export interface EmptyStateAction {
  label: string;
  onClick: () => void;
}

export interface EmptyStateProps {
  variant?: EmptyStateVariant;
  icon?: React.ReactNode;
  title?: string;
  description?: string;
  action?: EmptyStateAction;
  className?: string;
}

const defaultContent: Record<EmptyStateVariant, { icon: React.ReactNode; title: string; description: string }> = {
  "no-documents": {
    icon: (
      <svg viewBox="0 0 64 64" fill="none" className="w-16 h-16 text-slate-300">
        <rect x="12" y="8" width="32" height="40" rx="4" stroke="currentColor" strokeWidth="2.5" />
        <path d="M20 20h16M20 28h16M20 36h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="46" cy="46" r="10" fill="white" stroke="currentColor" strokeWidth="2" />
        <path d="M43 46h6M46 43v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
    title: "No documents yet",
    description: "Upload your first document to get started with AI extraction.",
  },
  "no-results": {
    icon: (
      <svg viewBox="0 0 64 64" fill="none" className="w-16 h-16 text-slate-300">
        <circle cx="28" cy="28" r="16" stroke="currentColor" strokeWidth="2.5" />
        <path d="M39 39l10 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M22 28h12M28 22v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
    title: "No results found",
    description: "Try adjusting your search or filter criteria.",
  },
  "all-processed": {
    icon: (
      <svg viewBox="0 0 64 64" fill="none" className="w-16 h-16 text-success">
        <circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="2.5" />
        <path d="M22 32l7 7 13-14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: "All documents processed!",
    description: "Your processing queue is clear. Great work!",
  },
  "no-exports": {
    icon: (
      <svg viewBox="0 0 64 64" fill="none" className="w-16 h-16 text-slate-300">
        <rect x="12" y="12" width="40" height="40" rx="6" stroke="currentColor" strokeWidth="2.5" />
        <path d="M32 22v20M24 38l8 8 8-8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: "No exports yet",
    description: "Export your documents to CSV, Excel, or PDF format.",
  },
  "failed": {
    icon: (
      <svg viewBox="0 0 64 64" fill="none" className="w-16 h-16 text-error">
        <circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="2.5" />
        <path d="M22 22l20 20M42 22L22 42" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
    title: "Processing failed",
    description: "Some documents failed to process. Please try again.",
  },
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  variant = "no-documents",
  icon,
  title,
  description,
  action,
  className,
}) => {
  const defaults = defaultContent[variant];

  return (
    <div className={cn("flex flex-col items-center justify-center text-center py-16 px-4", className)}>
      <div className="mb-5">{icon ?? defaults.icon}</div>
      <h3 className="text-base font-semibold text-text-primary mb-1.5">{title ?? defaults.title}</h3>
      <p className="text-sm text-text-secondary max-w-xs">{description ?? defaults.description}</p>
      {action && (
        <div className="mt-6">
          <Button variant="primary" onClick={action.onClick}>
            {action.label}
          </Button>
        </div>
      )}
    </div>
  );
};
