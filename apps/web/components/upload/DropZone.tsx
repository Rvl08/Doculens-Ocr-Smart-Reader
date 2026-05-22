"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, AlertCircle } from "lucide-react";

interface DropZoneProps {
  onFilesSelected: (files: File[]) => void;
  maxSize?: number; // Size in bytes
  allowedTypes?: string[];
}

export function DropZone({
  onFilesSelected,
  maxSize = 10 * 1024 * 1024, // Default 10MB
  allowedTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/heic",
    "image/tiff",
    "application/pdf",
  ],
}: DropZoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = 0;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + sizes[i];
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    setError(null);

    const validFiles: File[] = [];
    const filesArray = Array.from(fileList);

    for (const file of filesArray) {
      // Validate file type
      if (!allowedTypes.includes(file.type) && file.type !== "") {
        setError(`Invalid file type: ${file.name}. Allowed: JPG, PNG, WEBP, HEIC, TIFF, PDF.`);
        return;
      }

      // Check file size
      if (file.size > maxSize) {
        const sizeLimitStr = formatBytes(maxSize);
        setError(`File exceeds the ${sizeLimitStr} limit: ${file.name}`);
        return;
      }

      validFiles.push(file);
    }

    if (validFiles.length > 0) {
      onFilesSelected(validFiles);
    }
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer && e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const containerClasses = [
    "border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center transition-all duration-150 group cursor-pointer mb-6 relative overflow-hidden",
    isDragActive
      ? "border-primary bg-primary-subtle"
      : "border-border-strong bg-surface-raised hover:border-primary hover:bg-primary-subtle",
  ].join(" ");

  return (
    <div className="w-full">
      {error && (
        <div className="bg-error-subtle border border-error/30 text-error text-sm rounded-lg p-4 flex items-start gap-3 mb-4 animate-pulse-slow">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="flex-1 font-body-sm">{error}</div>
          <button
            onClick={() => setError(null)}
            className="text-on-surface-variant hover:text-error transition-colors text-xs font-semibold uppercase tracking-wider shrink-0 mt-0.5"
          >
            Dismiss
          </button>
        </div>
      )}

      <div
        data-testid="drop-zone-container"
        className={containerClasses}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={triggerFileInput}
      >
        <div className="mb-4 text-primary group-hover:scale-110 transition-transform duration-300">
          <UploadCloud className="w-[56px] h-[56px] stroke-[1.5px]" />
        </div>
        <h3 className="font-heading-md text-heading-md font-semibold text-on-background mb-1">
          Drop your documents here
        </h3>
        <p className="font-body-md text-body-md text-on-surface-variant mb-6">
          or{" "}
          <span className="font-semibold text-primary underline underline-offset-4 decoration-primary/30 hover:decoration-primary transition-colors">
            browse files
          </span>
        </p>
        <p className="font-body-sm text-[13px] text-outline">
          Supports JPG, PNG, WEBP, HEIC, PDF · Up to {formatBytes(maxSize)} per file
        </p>
        <input
          ref={fileInputRef}
          data-testid="file-input"
          accept=".jpg,.jpeg,.png,.webp,.heic,.tiff,.pdf"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          multiple
          type="file"
          onChange={handleChange}
        />
      </div>
    </div>
  );
}
