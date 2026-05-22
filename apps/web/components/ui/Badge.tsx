import React from "react";
import { cn } from "@/lib/utils";
import { Check, AlertCircle, Clock, Star, Sparkles, AlertTriangle } from "lucide-react";

export type BadgeStatus =
  | "pending_upload"
  | "uploaded"
  | "processing"
  | "pending_review"
  | "approved"
  | "failed"
  | "deleted"
  | "free"
  | "pro"
  | "business";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  status: BadgeStatus;
}

export const Badge: React.FC<BadgeProps> = ({ status, className, ...props }) => {
  // Mapping statuses to display name, styles, and icons
  const badgeConfig = {
    pending_upload: {
      label: "Pending Upload",
      classNames: "bg-slate-50 text-slate-600 border border-slate-200",
      icon: <Clock className="h-3.5 w-3.5" />,
    },
    uploaded: {
      label: "Uploaded",
      classNames: "bg-blue-50 text-blue-600 border border-blue-200",
      icon: <Check className="h-3.5 w-3.5" />,
    },
    processing: {
      label: "Processing",
      classNames: "bg-indigo-50 text-indigo-600 border border-indigo-200",
      icon: (
        <svg
          className="animate-spin h-3.5 w-3.5"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      ),
    },
    pending_review: {
      label: "Pending Review",
      classNames: "bg-warning/10 text-warning border border-warning/20",
      icon: <Clock className="h-3.5 w-3.5" />,
    },
    approved: {
      label: "Approved",
      classNames: "bg-success/10 text-success border border-success/20",
      icon: <Check className="h-3.5 w-3.5" />,
    },
    failed: {
      label: "Failed",
      classNames: "bg-error/10 text-error border border-error/20",
      icon: <AlertCircle className="h-3.5 w-3.5" />,
    },
    deleted: {
      label: "Deleted",
      classNames: "bg-slate-100 text-slate-500 border border-slate-200 line-through",
      icon: <AlertTriangle className="h-3.5 w-3.5" />,
    },
    free: {
      label: "Free",
      classNames: "bg-slate-100 text-slate-700 border border-slate-300 font-semibold",
      icon: <Star className="h-3.5 w-3.5" />,
    },
    pro: {
      label: "Pro",
      classNames: "bg-primary/10 text-primary border border-primary/20 font-semibold",
      icon: <Star className="h-3.5 w-3.5 fill-current" />,
    },
    business: {
      label: "Business",
      classNames: "bg-purple-50 text-purple-700 border border-purple-200 font-semibold",
      icon: <Sparkles className="h-3.5 w-3.5" />,
    },
  };

  const config = badgeConfig[status] || {
    label: status,
    classNames: "bg-slate-100 text-slate-700 border border-slate-200",
    icon: null,
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium tracking-wide shadow-2xs select-none",
        config.classNames,
        className
      )}
      {...props}
    >
      {config.icon}
      <span>{config.label}</span>
    </div>
  );
};
