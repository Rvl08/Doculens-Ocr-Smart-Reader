"use client";

import React from "react";
import { FileText, X, RefreshCw, CheckCircle, AlertCircle, Loader } from "lucide-react";
import { UploadFile } from "@/hooks/useUpload";

interface FileCardProps {
  file: UploadFile;
  onRetry?: (id: string) => void;
  onRemove?: (id: string) => void;
}

export function FileCard({ file, onRetry, onRemove }: FileCardProps) {
  const { id, file: rawFile, progress, status, error } = file;

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = 1;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  const getStatusText = () => {
    switch (status) {
      case "idle":
        return "Queued";
      case "uploading":
        return "Uploading...";
      case "confirming":
        return "Confirming...";
      case "done":
        return "Done";
      case "error":
        return error || "Upload failed";
      default:
        return "";
    }
  };

  const getFileIcon = () => {
    return <FileText className="w-5 h-5 text-primary" />;
  };

  const isUploadingOrConfirming = status === "uploading" || status === "confirming";

  return (
    <div className="border border-border rounded-[10px] p-4 bg-white shadow-[0_2px_4px_rgba(0,0,0,0.02)] transition-colors hover:border-border-strong relative overflow-hidden group">
      <div className="flex items-start gap-4 mb-3">
        <div className="w-10 h-10 rounded-lg bg-surface-container-low border border-border flex items-center justify-center shrink-0">
          {getFileIcon()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <h4 className="font-heading-sm text-heading-sm text-on-background truncate pr-4" title={rawFile.name}>
              {rawFile.name}
            </h4>
            <span className="font-mono text-mono text-on-surface-variant whitespace-nowrap">
              {formatBytes(rawFile.size)}
            </span>
          </div>
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className={`font-body-sm text-body-sm flex items-center gap-1.5 ${status === "error" ? "text-error" : ""}`}>
              {status === "error" && <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
              {isUploadingOrConfirming && <Loader className="w-3.5 h-3.5 animate-spin shrink-0" />}
              {status === "done" && <CheckCircle className="w-3.5 h-3.5 text-success shrink-0" />}
              {getStatusText()}
            </span>
            <span className={`font-mono text-mono font-medium ${status === "done" ? "text-success" : status === "error" ? "text-error" : "text-primary"}`}>
              {progress}%
            </span>
          </div>
        </div>
        {onRemove && !isUploadingOrConfirming && (
          <button
            onClick={() => onRemove(id)}
            className="text-on-surface-variant hover:text-error transition-colors shrink-0 p-1 rounded-full hover:bg-surface-container active:scale-95"
            title="Remove from queue"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Progress Track */}
      {status !== "done" && (
        <div className="h-1.5 w-full bg-surface-container-high rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              status === "error"
                ? "bg-error"
                : status === "idle"
                ? "bg-outline-variant w-0"
                : "bg-primary animate-pulse"
            }`}
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      )}

      {/* Error Retry Overlay/Controls */}
      {status === "error" && onRetry && (
        <div className="mt-3 flex items-center justify-end gap-2 border-t border-border pt-2.5">
          <button
            onClick={() => onRetry(id)}
            className="flex items-center gap-1.5 px-3 py-1 bg-primary-subtle text-primary border border-primary/20 hover:bg-primary-hover hover:text-white rounded-md text-xs font-semibold tracking-wide transition-colors active:scale-95"
          >
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        </div>
      )}
    </div>
  );
}
