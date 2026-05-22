"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FileText,
  UploadCloud,
  Download,
  Settings2,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed = false, onToggleCollapse }) => {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const navItems = [
    {
      label: "Dashboard",
      href: "/dashboard/",
      icon: LayoutDashboard,
    },
    {
      label: "Documents",
      href: "/documents/",
      icon: FileText,
      // Matches both list view and review page /documents/[id]
      match: (path: string) => path.startsWith("/documents") && !path.startsWith("/documents/upload"),
    },
    {
      label: "Upload",
      href: "/documents/upload/",
      icon: UploadCloud,
    },
    {
      label: "Export",
      href: "/export/",
      icon: Download,
    },
    {
      label: "Settings",
      href: "/settings/",
      icon: Settings2,
    },
  ];

  const handleLogout = async (e: React.MouseEvent) => {
    e.preventDefault();
    await logout();
  };

  const isActive = (item: typeof navItems[number]) => {
    if (item.match) {
      return item.match(pathname);
    }
    return pathname === item.href || pathname.startsWith(item.href);
  };

  return (
    <aside
      className={cn(
        "flex flex-col h-screen bg-sidebar-bg border-r border-slate-800 text-sidebar-text transition-all duration-200 shrink-0",
        collapsed ? "w-16" : "w-[240px]"
      )}
    >
      {/* Logo Area */}
      <div className="flex items-center justify-between h-14 px-4 border-b border-slate-800 shrink-0">
        <Link href="/dashboard/" prefetch={false} className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-white shrink-0 font-bold text-lg select-none">
            D
          </div>
          {!collapsed && (
            <span className="font-sans font-bold text-base text-white tracking-tight whitespace-nowrap animate-fadeIn">
              Doculens
            </span>
          )}
        </Link>
        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            className="hidden md:flex items-center justify-center w-6 h-6 rounded-md hover:bg-slate-800 text-sidebar-text hover:text-white transition-colors"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        )}
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto hide-scrollbar">
        {!collapsed && (
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Workspace
          </div>
        )}
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);

          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className={cn(
                "relative flex items-center h-9 px-3 rounded-lg transition-all duration-150 group",
                active
                  ? "bg-slate-800 text-white font-medium"
                  : "hover:bg-slate-800/50 hover:text-white"
              )}
            >
              {/* Left Accent Bar */}
              {active && (
                <div className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-primary" />
              )}
              
              <Icon
                className={cn(
                  "w-[18px] h-[18px] shrink-0",
                  active ? "text-white" : "text-sidebar-text group-hover:text-white"
                )}
              />

              {!collapsed && (
                <span className="ml-3 font-sans text-sm tracking-tight whitespace-nowrap overflow-hidden text-ellipsis animate-fadeIn">
                  {item.label}
                </span>
              )}

              {/* Tooltip on collapse hover */}
              {collapsed && (
                <div className="absolute left-full ml-2 px-2.5 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none shadow-lg whitespace-nowrap z-50">
                  {item.label}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer Profile Area */}
      <div className="p-3 border-t border-slate-800 shrink-0 bg-slate-900/40">
        <div className={cn("flex items-center justify-between", collapsed ? "flex-col gap-3.5" : "gap-3")}>
          {/* Avatar and Info */}
          <div className="flex items-center min-w-0 gap-3">
            <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-slate-800 border border-slate-700 text-white shrink-0 font-semibold text-xs overflow-hidden select-none">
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
            {!collapsed && (
              <div className="flex flex-col min-w-0 animate-fadeIn">
                <span className="font-sans text-xs font-bold text-white tracking-tight truncate leading-tight">
                  {user?.name || "Doculens User"}
                </span>
                <span className="font-sans text-[10px] text-slate-500 truncate leading-none mt-0.5">
                  {user?.email || ""}
                </span>
                <Badge
                  status={user?.plan || "free"}
                  className="mt-1.5 self-start scale-[0.8] origin-left shrink-0"
                />
              </div>
            )}
          </div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className={cn(
              "flex items-center justify-center rounded-lg hover:bg-slate-800 hover:text-error text-sidebar-text transition-colors shrink-0",
              collapsed ? "w-8 h-8" : "w-8 h-8"
            )}
            title="Log out"
            aria-label="Log out"
          >
            <LogOut className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>
    </aside>
  );
};
