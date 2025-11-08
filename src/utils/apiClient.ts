/**
 * API client utility
 */

const BACKEND_BASE_URL =
  import.meta.env.VITE_BACKEND_BASE_URL || "https://api.legalens.org";

export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  ok: boolean;
  status: number;
}

/**
 * Create headers
 */
function createHeaders(customHeaders: HeadersInit = {}): HeadersInit {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...customHeaders,
  };

  return headers;
}

/**
 * Make an API request
 */
export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = endpoint.startsWith("http")
    ? endpoint
    : `${BACKEND_BASE_URL}${endpoint}`;

  const headers = createHeaders(options.headers);

  const fetchOptions: RequestInit = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, fetchOptions);

    const contentType = response.headers.get("content-type");
    const isJson = contentType?.includes("application/json");

    let data: T | undefined;
    if (isJson) {
      try {
        data = await response.json();
      } catch {
        // Response might be empty or invalid JSON
      }
    } else {
      const text = await response.text();
      if (text) {
        try {
          data = JSON.parse(text) as T;
        } catch {
          // Not JSON, return as text
          data = text as unknown as T;
        }
      }
    }

    return {
      ok: response.ok,
      status: response.status,
      data: data as T,
      error: response.ok
        ? undefined
        : (data as any)?.error || (data as any)?.message || "Request failed",
    };
  } catch (error) {
    console.error("API request failed:", error);
    return {
      ok: false,
      status: 0,
      error: error instanceof Error ? error.message : "Network error",
    };
  }
}

/**
 * GET request
 */
export function apiGet<T = any>(
  endpoint: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  return apiRequest<T>(endpoint, { ...options, method: "GET" });
}

/**
 * POST request
 */
export function apiPost<T = any>(
  endpoint: string,
  body?: any,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  const headers: HeadersInit = {};

  // Don't set Content-Type for FormData
  if (!(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  return apiRequest<T>(endpoint, {
    ...options,
    method: "POST",
    headers: {
      ...headers,
      ...options?.headers,
    },
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
}

/**
 * PUT request
 */
export function apiPut<T = any>(
  endpoint: string,
  body?: any,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  return apiRequest<T>(endpoint, {
    ...options,
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/**
 * DELETE request
 */
export function apiDelete<T = any>(
  endpoint: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  return apiRequest<T>(endpoint, { ...options, method: "DELETE" });
}
