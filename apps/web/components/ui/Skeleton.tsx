import React from "react";
import { cn } from "@/lib/utils";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "text" | "paragraph" | "thumbnail" | "circular";
  width?: string;
  height?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  variant = "text",
  width,
  height,
  className,
  ...props
}) => {
  const variants = {
    text: "h-4 rounded-md",
    paragraph: "h-24 rounded-md",
    thumbnail: "rounded-lg aspect-video",
    circular: "rounded-full",
  };

  return (
    <div
      className={cn(
        "animate-pulse bg-slate-200",
        variants[variant],
        className
      )}
      style={{ width, height }}
      {...props}
    />
  );
};
