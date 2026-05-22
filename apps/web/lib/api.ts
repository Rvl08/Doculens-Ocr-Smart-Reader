import Cookies from "js-cookie";

export class ApiError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
    this.name = "ApiError";
  }
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code?: string;
  };
}

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8787").replace(/\/$/, "");
const BASE_URL = `${API_URL}/api`;

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${BASE_URL}${path}`;
  const headers: Record<string, string> = {};

  if (options.headers) {
    if (options.headers instanceof Headers) {
      options.headers.forEach((value, key) => {
        headers[key] = value;
      });
    } else if (Array.isArray(options.headers)) {
      options.headers.forEach(([key, value]) => {
        headers[key] = value;
      });
    } else {
      Object.assign(headers, options.headers);
    }
  }

  // Automatically attach authorization token if present
  const token = Cookies.get("doculens_token");
  if (token && !headers["Authorization"] && !headers["authorization"]) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // Set default Content-Type to application/json if sending a body and not already set
  if (options.body && !headers["Content-Type"] && !headers["content-type"] && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (error) {
    throw new Error("NETWORK_ERROR");
  }

  let json: ApiResponse<T>;
  try {
    json = await response.json();
  } catch (e) {
    throw new Error(response.statusText || "Invalid JSON response");
  }

  if (!response.ok) {
    if (response.status === 401) {
      Cookies.remove("doculens_token");
      if (typeof window !== "undefined") {
        window.location.href = "/auth/login/";
      }
    }
    const errorMessage = json.error?.message || "API request failed";
    const errorCode = json.error?.code || "API_ERROR";
    throw new ApiError(errorMessage, errorCode);
  }

  if (!json.success || json.data === undefined) {
    const errorMessage = json.error?.message || "API request was not successful";
    const errorCode = json.error?.code || "API_ERROR";
    throw new ApiError(errorMessage, errorCode);
  }

  return json.data;
}

export const api = {
  get<T>(path: string, options?: RequestInit): Promise<T> {
    return apiFetch<T>(path, { ...options, method: "GET" });
  },

  post<T>(path: string, body?: any, options?: RequestInit): Promise<T> {
    const fetchOptions: RequestInit = {
      ...options,
      method: "POST",
    };
    if (body !== undefined) {
      fetchOptions.body = body instanceof FormData ? body : JSON.stringify(body);
    }
    return apiFetch<T>(path, fetchOptions);
  },

  put<T>(path: string, body?: any, options?: RequestInit): Promise<T> {
    const fetchOptions: RequestInit = {
      ...options,
      method: "PUT",
    };
    if (body !== undefined) {
      fetchOptions.body = body instanceof FormData ? body : JSON.stringify(body);
    }
    return apiFetch<T>(path, fetchOptions);
  },

  delete<T>(path: string, options?: RequestInit): Promise<T> {
    return apiFetch<T>(path, { ...options, method: "DELETE" });
  },
};
