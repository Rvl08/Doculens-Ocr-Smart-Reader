import React from "react";
import { cn } from "@/lib/utils";
import { ConfidenceBar } from "./ConfidenceBar";
import { Info } from "lucide-react";

export interface ConfidenceFieldProps {
  label: string;
  value: number; // confidence 0.0-1.0
  reason?: string;
  children: React.ReactNode;
  className?: string;
  id?: string;
}

export const ConfidenceField: React.FC<ConfidenceFieldProps> = ({
  label,
  value,
  reason,
  children,
  className,
  id,
}) => {
  const isLow = value < 0.5;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
          {label}
        </label>
        {reason && (
          <div className="relative group">
            <Info className="h-3.5 w-3.5 text-text-tertiary cursor-help" />
            <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block z-50 w-56 pointer-events-none">
              <div className="bg-slate-800 text-white text-xs rounded-md px-2.5 py-1.5 shadow-lg">
                {reason}
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Wrapped input with low-confidence border highlight */}
      <div
        className={cn(
          "rounded-lg transition-all duration-200",
          isLow && "ring-1 ring-error/30 ring-offset-1"
        )}
      >
        {children}
      </div>
      {/* Confidence bar below the input */}
      <ConfidenceBar value={value} showBadge fieldName={label} />
    </div>
  );
};
