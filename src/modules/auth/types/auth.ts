export type EmailTokenType = "verify_email" | "reset_password";
export type OAuthProviderName = "google" | "github";

export interface UserSession {
  userId: string;
  email: string;
  emailVerified: boolean;
  expiresAt: number;
}

export interface AuthInput {
  email: string;
  password: string;
}

export interface AuthResponseUser {
  id: string;
  email: string;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}
