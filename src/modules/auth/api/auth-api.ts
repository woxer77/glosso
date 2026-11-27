import { apiClient, getApiErrorMessage } from "@/lib/api-client";
import { tCurrent } from "@/modules/i18n";
import type { AuthInput, AuthResponseUser } from "../types/auth";

export interface AuthSuccessResponse {
  user: AuthResponseUser;
}

export interface AuthErrorResponse {
  error: string;
  code?: string;
}

export async function signInApi(input: AuthInput): Promise<AuthSuccessResponse> {
  try {
    const response = await apiClient.post<AuthSuccessResponse>("/api/auth/sign-in", {
      email: input.email.trim().toLowerCase(),
      password: input.password,
    });
    return response.data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, tCurrent("auth.signInFailed")));
  }
}

export async function signUpApi(input: AuthInput): Promise<AuthSuccessResponse> {
  try {
    const response = await apiClient.post<AuthSuccessResponse>("/api/auth/sign-up", {
      email: input.email.trim().toLowerCase(),
      password: input.password,
    });
    return response.data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, tCurrent("auth.signUpFailed")));
  }
}
