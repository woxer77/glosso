import type { AuthInput, AuthResponseUser } from "../types/auth";

interface AuthSuccessResponse {
  user: AuthResponseUser;
}

interface AuthErrorResponse {
  error: string;
  code?: string;
}

export async function signInApi(input: AuthInput): Promise<AuthSuccessResponse> {
  const response = await fetch("/api/auth/sign-in", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: input.email.trim().toLowerCase(),
      password: input.password,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error((data as AuthErrorResponse).error || "Failed to sign in. Please check your credentials.");
  }

  return data as AuthSuccessResponse;
}

export async function signUpApi(input: AuthInput): Promise<AuthSuccessResponse> {
  const response = await fetch("/api/auth/sign-up", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: input.email.trim().toLowerCase(),
      password: input.password,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error((data as AuthErrorResponse).error || "Failed to create account. Please try again.");
  }

  return data as AuthSuccessResponse;
}
