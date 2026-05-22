"use client";

import { useState, useCallback, useMemo } from "react";
import { api, apiFetch } from "../lib/api";

export interface UploadFile {
  id: string;
  file: File;
  progress: number;
  status: "idle" | "uploading" | "confirming" | "done" | "error";
  error?: string;
}

export function useUpload() {
  const [files, setFiles] = useState<UploadFile[]>([]);

  const addFiles = useCallback((newFiles: File[]) => {
    const mapped: UploadFile[] = newFiles.map((file) => ({
      id: Math.random().toString(36).substring(2, 15) + Date.now().toString(36),
      file,
      progress: 0,
      status: "idle",
      error: undefined,
    }));
    setFiles((prev) => [...prev, ...mapped]);
  }, []);

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const resetQueue = useCallback(() => {
    setFiles([]);
  }, []);

  const uploadSingleFile = useCallback(async (uploadFile: UploadFile) => {
    // 1. Mark as uploading
    setFiles((prev) =>
      prev.map((f) =>
        f.id === uploadFile.id ? { ...f, status: "uploading", progress: 10, error: undefined } : f
      )
    );

    let documentId = "";
    let presignedUrl = "";

    // 2. Request presigned URL from API
    try {
      const presignResponse = await api.post<{
        documentId: string;
        presignedUrl: string;
        r2Key: string;
      }>("/documents/presign", {
        filename: uploadFile.file.name,
        fileType: uploadFile.file.type,
        fileSize: uploadFile.file.size,
      });

      documentId = presignResponse.documentId;
      presignedUrl = presignResponse.presignedUrl;

      setFiles((prev) =>
        prev.map((f) => (f.id === uploadFile.id ? { ...f, progress: 30 } : f))
      );
    } catch (err: any) {
      const errMsg = err?.message || "Failed to retrieve upload details";
      setFiles((prev) =>
        prev.map((f) =>
          f.id === uploadFile.id ? { ...f, status: "error", error: errMsg } : f
        )
      );
      return;
    }

    // 3. PUT raw file to Worker upload endpoint (auth header added automatically by apiFetch)
    try {
      await apiFetch<{ uploaded: boolean }>(`/documents/${documentId}/upload`, {
        method: "PUT",
        body: uploadFile.file,
        headers: {
          "Content-Type": uploadFile.file.type,
        },
      });

      setFiles((prev) =>
        prev.map((f) => (f.id === uploadFile.id ? { ...f, status: "confirming", progress: 80 } : f))
      );
    } catch (err: any) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === uploadFile.id
            ? { ...f, status: "error", error: "Upload failed (R2 Network Error)" }
            : f
        )
      );
      return;
    }

    // 4. Confirm document upload completion with backend
    try {
      await api.post("/documents/confirm", {
        documentId,
      });

      setFiles((prev) =>
        prev.map((f) =>
          f.id === uploadFile.id ? { ...f, status: "done", progress: 100 } : f
        )
      );
    } catch (err: any) {
      const errMsg = err?.message || "Failed to confirm upload";
      setFiles((prev) =>
        prev.map((f) =>
          f.id === uploadFile.id ? { ...f, status: "error", error: errMsg } : f
        )
      );
    }
  }, []);

  const uploadAll = useCallback(async () => {
    const idleOrErrorFiles = files.filter((f) => f.status === "idle" || f.status === "error");
    if (idleOrErrorFiles.length === 0) return;

    await Promise.all(idleOrErrorFiles.map((f) => uploadSingleFile(f)));
  }, [files, uploadSingleFile]);

  const retryFile = useCallback(
    async (id: string) => {
      const fileToRetry = files.find((f) => f.id === id);
      if (fileToRetry) {
        await uploadSingleFile(fileToRetry);
      }
    },
    [files, uploadSingleFile]
  );

  const isUploading = useMemo(() => {
    return files.some((f) => f.status === "uploading" || f.status === "confirming");
  }, [files]);

  const isSuccess = useMemo(() => {
    return files.length > 0 && files.every((f) => f.status === "done");
  }, [files]);

  return {
    files,
    addFiles,
    removeFile,
    retryFile,
    uploadAll,
    resetQueue,
    isUploading,
    isSuccess,
  };
}
