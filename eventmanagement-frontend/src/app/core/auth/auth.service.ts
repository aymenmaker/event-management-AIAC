import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { API_ROUTES } from '../api/api-routes';
import { AuthResponse, isRequesterType, LoginRequest, Role, User } from '../models/api.models';

const STORAGE_KEY = 'aiac.auth';
interface StoredAuth { token: string; user: User; expiresAt: number; }

function isUser(value: unknown): value is User {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<User>;
  return typeof candidate.id === 'number'
    && typeof candidate.firstName === 'string'
    && typeof candidate.lastName === 'string'
    && typeof candidate.fullName === 'string'
    && typeof candidate.email === 'string'
    && (candidate.role === 'ADMIN' || candidate.role === 'MEMBER')
    && (candidate.requesterType === null || candidate.requesterType === undefined || isRequesterType(candidate.requesterType))
    && typeof candidate.enabled === 'boolean';
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient); private readonly router = inject(Router);
  private readonly state = signal<StoredAuth | null>(this.readStored());
  readonly user = computed(() => this.state()?.user ?? null); readonly authenticated = computed(() => !!this.validToken());
  login(request: LoginRequest): Observable<AuthResponse> { return this.http.post<AuthResponse>(`${environment.apiUrl}${API_ROUTES.auth.login}`, request).pipe(tap(response => this.persist(response))); }
  refreshUser(): Observable<User> { return this.http.get<User>(`${environment.apiUrl}${API_ROUTES.auth.me}`).pipe(tap(user => { const current = this.state(); if (current) this.setState({ ...current, user }); })); }
  token(): string | null { return this.validToken(); }
  hasRole(role: Role): boolean { return this.user()?.role === role; }
  dashboardUrl(): string { return this.user()?.role === 'ADMIN' ? '/admin/dashboard' : this.user()?.role === 'MEMBER' ? '/member/dashboard' : '/login'; }
  logout(redirect = true): void { this.state.set(null); localStorage.removeItem(STORAGE_KEY); if (redirect) void this.router.navigateByUrl('/login'); }
  private persist(response: AuthResponse): void { this.setState({ token: response.accessToken, user: response.user, expiresAt: Date.now() + response.expiresInSeconds * 1000 }); }
  private setState(value: StoredAuth): void { this.state.set(value); localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); }
  private validToken(): string | null { const current = this.state(); if (!current || current.expiresAt <= Date.now()) { if (current) this.logout(false); return null; } return current.token; }
  private readStored(): StoredAuth | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const value = JSON.parse(raw) as Partial<StoredAuth>;
      const valid = typeof value.token === 'string'
        && value.token.trim().length > 0
        && typeof value.expiresAt === 'number'
        && Number.isFinite(value.expiresAt)
        && value.expiresAt > Date.now()
        && isUser(value.user)
        && value.user.enabled;
      if (valid) return value as StoredAuth;
    } catch {
      // Invalid or legacy sessions are discarded below.
    }
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}
