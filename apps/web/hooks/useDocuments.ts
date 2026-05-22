import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { DocumentWithExtraction } from "@doculens/shared";

export interface DocumentListFilters {
  page?: number;
  limit?: number;
  status?: string;
  date_from?: string;
  date_to?: string;
  vendor_name?: string;
  search?: string;
}

export interface DocumentListMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface DocumentListResponse {
  results: DocumentWithExtraction[];
  meta: DocumentListMeta;
}

function buildQueryString(filters: DocumentListFilters): string {
  const params = new URLSearchParams();
  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));
  if (filters.status) params.set("status", filters.status);
  if (filters.date_from) params.set("date_from", filters.date_from);
  if (filters.date_to) params.set("date_to", filters.date_to);
  if (filters.vendor_name) params.set("vendor_name", filters.vendor_name);
  if (filters.search) params.set("search", filters.search);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function useDocuments(filters: DocumentListFilters = {}) {
  return useQuery<DocumentListResponse>({
    queryKey: ["documents", filters],
    queryFn: () =>
      api.get<DocumentListResponse>(`/documents${buildQueryString(filters)}`),
    staleTime: 30_000,
  });
}

export function useDocument(id: string) {
  return useQuery<DocumentWithExtraction>({
    queryKey: ["document", id],
    queryFn: () => api.get<DocumentWithExtraction>(`/documents/${id}`),
    enabled: !!id,
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<{ message: string }>(`/documents/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      queryClient.invalidateQueries({ queryKey: ["user-usage"] });
    },
  });
}

export function useRestoreDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post<{ message: string }>(`/documents/${id}/restore`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
  });
}

export function useRetryDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post<{ status: string }>(`/documents/${id}/retry`),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ["document", id] });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
  });
}