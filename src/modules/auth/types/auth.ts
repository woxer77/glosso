export interface UserSession {
  userId: string;
  email: string;
  expiresAt: number;
}

export interface AuthInput {
  email: string;
  password: string;
}

export interface AuthResponseUser {
  id: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}
