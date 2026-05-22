"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/Button";
import { Bell, UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TopBarProps {
  title?: string;
  className?: string;
}

export const TopBar: React.FC<TopBarProps> = ({ title, className }) => {
  const pathname = usePathname();
  const { user } = useAuth();

  // Get default title from pathname if not explicitly provided
  const getDefaultTitle = () => {
    if (pathname.startsWith("/dashboard")) return "Dashboard";
    if (pathname.startsWith("/documents/upload")) return "Upload Documents";
    if (pathname.startsWith("/documents/")) return "Document Review";
    if (pathname.startsWith("/documents")) return "Documents";
    if (pathname.startsWith("/export")) return "Export Data";
    if (pathname.startsWith("/settings")) return "Settings";
    return "Doculens";
  };

  const pageTitle = title || getDefaultTitle();
  const showUploadButton = !pathname.includes("/documents/upload");

  return (
    <header
      className={cn(
        "flex items-center justify-between h-14 px-6 border-b border-border bg-white shrink-0 shadow-sm relative z-40",
        className
      )}
    >
      {/* Title / Breadcrumbs */}
      <div className="flex items-center gap-3">
        <h1 className="font-sans font-semibold text-lg text-text-primary tracking-tight">
          {pageTitle}
        </h1>
      </div>

      {/* Right Side Actions */}
      <div className="flex items-center gap-4">
        {/* Upload Button */}
        {showUploadButton && (
          <Link href="/documents/upload/" prefetch={false}>
            <Button
              variant="primary"
              size="sm"
              className="hidden sm:inline-flex items-center gap-1.5 h-8 font-semibold"
            >
              <UploadCloud size={14} />
              Upload Documents
            </Button>
          </Link>
        )}

        {/* Notification Bell */}
        <button
          className="relative flex items-center justify-center w-8 h-8 rounded-full text-text-secondary hover:text-text-primary hover:bg-slate-50 transition-colors"
          aria-label="View notifications"
        >
          <Bell size={18} />
          {/* Subtle indicator dot */}
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error" />
        </button>

        {/* Divider */}
        <div className="w-px h-6 bg-border" />

        {/* User Avatar & Plan Info */}
        <Link href="/settings/" prefetch={false} className="flex items-center gap-2">
          <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-primary-subtle border border-primary/10 text-primary font-bold text-xs overflow-hidden select-none">
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.name || "User avatar"}
                className="w-full h-full object-cover"
              />
            ) : (
              user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "U"
            )}
          </div>
        </Link>
      </div>
    </header>
  );
};
