import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map } from 'rxjs';
import { ApiService } from '../services/api.service';
import { AuthSession, AuthUser, LoginRequest, LoginResponse, Role } from '../models/auth.model';

const STORAGE_KEY = 'vo.session';
const FALLBACK_TTL_MS = 30 * 60 * 1000;

export function jwtExpiry(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    const exp = (JSON.parse(json) as { exp?: number }).exp;
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export function normalizeRole(role: string): string {
  return role.replace(/^ROLE_/, '').toUpperCase();
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly session = signal<AuthSession | null>(this.restore());

  readonly user = computed<AuthUser | null>(() => this.session()?.user ?? null);

  token(): string | null {
    return this.isAuthenticated() ? (this.session()?.token ?? null) : null;
  }

  isAuthenticated(): boolean {
    const s = this.session();
    return !!s && s.expiresAt > Date.now();
  }

  hasAnyRole(roles?: readonly Role[]): boolean {
    const user = this.session()?.user;
    if (!user) return false;
    if (!roles?.length) return true;
    const owned = user.roles.map(normalizeRole);
    return roles.some((r) => owned.includes(r));
  }

  login(credentials: LoginRequest): Observable<AuthUser> {
    return this.api.post<LoginResponse>('auth/login', credentials).pipe(
      map((res) => {
        const session: AuthSession = {
          token: res.accessToken,
          expiresAt: res.expiresAt ?? jwtExpiry(res.accessToken) ?? Date.now() + FALLBACK_TTL_MS,
          user: res.user,
        };
        this.session.set(session);
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
        return res.user;
      }),
    );
  }

  clear(): void {
    this.session.set(null);
    sessionStorage.removeItem(STORAGE_KEY);
  }

  logout(returnUrl?: string, reason?: 'expired'): void {
    this.clear();
    const queryParams: Record<string, string> = {};
    if (returnUrl) queryParams['returnUrl'] = returnUrl;
    if (reason) queryParams['reason'] = reason;
    void this.router.navigate(['/admin/login'], { queryParams });
  }

  private restore(): AuthSession | null {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw) as AuthSession;
      return s.expiresAt > Date.now() ? s : null;
    } catch {
      return null;
    }
  }
}
