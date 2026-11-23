import axios, { AxiosError } from "axios";

export const apiClient = axios.create({
  baseURL: "",
  headers: {
    "Content-Type": "application/json",
  },
});

export interface ApiErrorPayload {
  error?: string;
  message?: string;
  code?: string;
  details?: unknown;
}

/**
 * Extracts a user-friendly error message from any error, with special handling for AxiosError
 */
export function getApiErrorMessage(error: unknown, fallbackMessage = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiErrorPayload>;
    const payload = axiosError.response?.data;
    if (payload?.error && typeof payload.error === "string") {
      return payload.error;
    }
    if (payload?.message && typeof payload.message === "string") {
      return payload.message;
    }
    if (axiosError.message && !axiosError.response) {
      return "Network error. Please check your internet connection.";
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallbackMessage;
}
