import axios from "axios";
import { apiClient, getApiErrorMessage } from "@/lib/api-client";
import { tCurrent } from "@/modules/i18n";
import type { AuthInput, AuthResponseUser } from "../types/auth";

export interface AuthSuccessResponse {
  user: AuthResponseUser;
}

export interface SignUpSuccessResponse {
  user: AuthResponseUser;
  verificationRequired: true;
}

export interface AuthErrorResponse {
  error: string;
  code?: string;
}

export class AuthRequestError extends Error {
  constructor(
    message: string,
    public readonly code?: string
  ) {
    super(message);
    this.name = "AuthRequestError";
  }
}

function extractErrorCode(error: unknown): string | undefined {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as AuthErrorResponse | undefined;
    return typeof data?.code === "string" ? data.code : undefined;
  }
  return undefined;
}

export async function signInApi(input: AuthInput): Promise<AuthSuccessResponse> {
  try {
    const response = await apiClient.post<AuthSuccessResponse>("/api/auth/sign-in", {
      email: input.email.trim().toLowerCase(),
      password: input.password,
    });
    return response.data;
  } catch (error) {
    throw new AuthRequestError(
      getApiErrorMessage(error, tCurrent("auth.signInFailed")),
      extractErrorCode(error)
    );
  }
}

export async function signUpApi(input: AuthInput): Promise<SignUpSuccessResponse> {
  try {
    const response = await apiClient.post<SignUpSuccessResponse>("/api/auth/sign-up", {
      email: input.email.trim().toLowerCase(),
      password: input.password,
    });
    return response.data;
  } catch (error) {
    throw new AuthRequestError(
      getApiErrorMessage(error, tCurrent("auth.signUpFailed")),
      extractErrorCode(error)
    );
  }
}

export async function verifyEmailApi(token: string): Promise<AuthSuccessResponse> {
  try {
    const response = await apiClient.post<AuthSuccessResponse>("/api/auth/verify-email", {
      token,
    });
    return response.data;
  } catch (error) {
    throw new AuthRequestError(
      getApiErrorMessage(error, tCurrent("auth.verifyTokenInvalidOrExpired")),
      extractErrorCode(error)
    );
  }
}

export async function resendVerificationApi(email: string): Promise<{ ok: true }> {
  try {
    const response = await apiClient.post<{ ok: true }>("/api/auth/resend-verification", {
      email: email.trim().toLowerCase(),
    });
    return response.data;
  } catch (error) {
    throw new AuthRequestError(
      getApiErrorMessage(error, tCurrent("auth.resendVerificationFailed")),
      extractErrorCode(error)
    );
  }
}

export async function forgotPasswordApi(email: string): Promise<{ ok: true }> {
  try {
    const response = await apiClient.post<{ ok: true }>("/api/auth/forgot-password", {
      email: email.trim().toLowerCase(),
    });
    return response.data;
  } catch (error) {
    throw new AuthRequestError(
      getApiErrorMessage(error, tCurrent("auth.forgotPasswordFailed")),
      extractErrorCode(error)
    );
  }
}

export async function resetPasswordApi(input: {
  token: string;
  password: string;
}): Promise<{ ok: true }> {
  try {
    const response = await apiClient.post<{ ok: true }>("/api/auth/reset-password", {
      token: input.token,
      password: input.password,
    });
    return response.data;
  } catch (error) {
    throw new AuthRequestError(
      getApiErrorMessage(error, tCurrent("auth.resetPasswordFailed")),
      extractErrorCode(error)
    );
  }
}
