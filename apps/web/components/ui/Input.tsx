import React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", label, error, helperText, icon, rightElement, disabled, id, ...props }, ref) => {
    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label htmlFor={id} className="text-xs font-semibold uppercase tracking-wider text-text/60">
            {label}
          </label>
        )}
        <div className="relative flex items-center w-full">
          {icon && (
            <div className="absolute left-3.5 flex items-center justify-center text-text/40 pointer-events-none">
              {icon}
            </div>
          )}
          <input
            id={id}
            type={type}
            ref={ref}
            disabled={disabled}
            className={cn(
              "w-full h-11 px-3.5 rounded-lg border border-border bg-white text-text font-normal text-sm transition-all duration-200",
              "placeholder:text-text/30",
              "focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10",
              "disabled:bg-surface disabled:text-text/40 disabled:cursor-not-allowed",
              icon && "pl-11",
              rightElement && "pr-11",
              error && "border-error focus:border-error focus:ring-error/10 bg-error/[0.02]",
              className
            )}
            {...props}
          />
          {rightElement && (
            <div className="absolute right-3.5 flex items-center justify-center">
              {rightElement}
            </div>
          )}
        </div>
        {error ? (
          <span className="text-xs font-medium text-error mt-0.5 animate-fadeIn">
            {error}
          </span>
        ) : helperText ? (
          <span className="text-xs text-text/50 mt-0.5">
            {helperText}
          </span>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
