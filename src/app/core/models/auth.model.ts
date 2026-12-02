export type Role = 'ADMIN' | 'STAFF';

export interface AuthUser {
  id: string;
  name: string;
  username: string;
  roles: string[];
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  /** Optional epoch-millis expiry. Falls back to the JWT `exp` claim. */
  expiresAt?: number;
  user: AuthUser;
}

export interface AuthSession {
  token: string;
  expiresAt: number;
  user: AuthUser;
}
