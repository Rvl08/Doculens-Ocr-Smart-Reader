import React from "react";
import { cn } from "@/lib/utils";

export interface ConfidenceBarProps {
  value: number; // 0.0 to 1.0
  showBadge?: boolean;
  fieldName?: string;
  className?: string;
}

function getConfidenceLevel(value: number): "high" | "medium" | "low" {
  if (value > 0.8) return "high";
  if (value >= 0.5) return "medium";
  return "low";
}

export const ConfidenceBar: React.FC<ConfidenceBarProps> = ({
  value,
  showBadge = false,
  fieldName,
  className,
}) => {
  const level = getConfidenceLevel(value);
  const percentage = Math.round(value * 100);

  const fillColors = {
    high: "bg-confidence-high",
    medium: "bg-confidence-medium",
    low: "bg-confidence-low",
  };

  const badgeColors = {
    high: "bg-confidence-high-bg text-confidence-high",
    medium: "bg-confidence-medium-bg text-confidence-medium",
    low: "bg-confidence-low-bg text-confidence-low",
  };

  const dotColors = {
    high: "bg-confidence-high",
    medium: "bg-confidence-medium",
    low: "bg-confidence-low",
  };

  const tooltipMessages = {
    high: "High confidence — AI result is reliable.",
    medium: "Medium confidence — review before approving.",
    low: "Low confidence — manual verification required.",
  };

  return (
    <div className={cn("w-full", className)}>
      <div className="relative group flex items-center gap-2">
        {/* Bar track */}
        <div className="flex-1 h-[3px] bg-slate-100 rounded-full overflow-hidden">
          <div
            data-testid="confidence-bar-fill"
            className={cn("h-full rounded-full transition-all duration-500", fillColors[level])}
            style={{ width: `${percentage}%` }}
          />
        </div>

        {/* Badge */}
        {showBadge && (
          <span
            className={cn(
              "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0",
              badgeColors[level]
            )}
          >
            <span className={cn("w-1.5 h-1.5 rounded-full", dotColors[level])} />
            {percentage}%
          </span>
        )}

        {/* Tooltip on hover */}
        <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-50 pointer-events-none">
          <div className="bg-slate-800 text-white text-xs rounded-md px-2.5 py-1.5 whitespace-nowrap shadow-lg">
            {fieldName && <span className="font-medium">{fieldName}: </span>}
            {tooltipMessages[level]}
          </div>
        </div>
      </div>
    </div>
  );
};
