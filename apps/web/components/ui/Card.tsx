import React from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg";
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className,
  padding = "md",
  hoverable = false,
  ...props
}) => {
  const paddings = {
    none: "",
    sm: "p-4",
    md: "p-6",
    lg: "p-8",
  };

  return (
    <div
      className={cn(
        "bg-white rounded-xl border border-border shadow-sm",
        paddings[padding],
        hoverable &&
          "cursor-pointer transition-all duration-150 hover:border-border/80 hover:shadow-md active:scale-[0.99]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
