import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { API_ROUTES } from '../api/api-routes';
import { AuthResponse, isRequesterType, LoginRequest, Role, User } from '../models/api.models';
import { browserStorage } from '../services/browser-storage';

const STORAGE_KEY = 'aiac.auth';
/** setTimeout fires immediately for delays above 2^31-1 ms (~24.8 days). */
const MAX_TIMER_DELAY = 2_147_483_647;

interface StoredAuth {
  token: string;
  user: User;
  expiresAt: number;
}

function isUser(value: unknown): value is User {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<User>;
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.firstName === 'string' &&
    typeof candidate.lastName === 'string' &&
    typeof candidate.fullName === 'string' &&
    typeof candidate.email === 'string' &&
    (candidate.role === 'ADMIN' || candidate.role === 'MEMBER') &&
    (candidate.requesterType === null ||
      candidate.requesterType === undefined ||
      isRequesterType(candidate.requesterType)) &&
    typeof candidate.enabled === 'boolean'
  );
}

function isStoredAuth(value: Partial<StoredAuth>): value is StoredAuth {
  return (
    typeof value.token === 'string' &&
    value.token.trim().length > 0 &&
    typeof value.expiresAt === 'number' &&
    Number.isFinite(value.expiresAt) &&
    value.expiresAt > Date.now() &&
    isUser(value.user) &&
    value.user.enabled
  );
}

/**
 * Holds the authenticated session (JWT + user profile) as a signal and keeps it
 * in sync with browser storage.
 *
 * Expiry is enforced two ways: a timer ends the session (and returns to the login
 * page) the moment the token expires, and {@link token} re-checks the deadline on
 * every read in case the timer was delayed (e.g. the device was asleep).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly state = signal<StoredAuth | null>(this.readStored());
  private expiryTimer: ReturnType<typeof setTimeout> | undefined;

  readonly user = computed(() => this.state()?.user ?? null);
  /** Reactive session flag for templates. Guards should prefer {@link isAuthenticated}. */
  readonly authenticated = computed(() => this.state() !== null);

  constructor() {
    const stored = this.state();
    if (stored) this.scheduleExpiry(stored.expiresAt);
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}${API_ROUTES.auth.login}`, request)
      .pipe(tap((response) => this.persist(response)));
  }

  refreshUser(): Observable<User> {
    return this.http.get<User>(`${environment.apiUrl}${API_ROUTES.auth.me}`).pipe(
      tap((user) => {
        const current = this.state();
        if (current) this.setState({ ...current, user });
      }),
    );
  }

  /** The bearer token, or null when there is no session or it has just expired. */
  token(): string | null {
    const current = this.state();
    if (!current) return null;
    if (current.expiresAt <= Date.now()) {
      this.logout(false);
      return null;
    }
    return current.token;
  }

  /** Non-reactive check that also discards a session whose token has expired. */
  isAuthenticated(): boolean {
    return this.token() !== null;
  }

  hasRole(role: Role): boolean {
    return this.user()?.role === role;
  }

  dashboardUrl(): string {
    switch (this.user()?.role) {
      case 'ADMIN':
        return '/admin/dashboard';
      case 'MEMBER':
        return '/member/dashboard';
      default:
        return '/login';
    }
  }

  logout(redirect = true): void {
    clearTimeout(this.expiryTimer);
    this.expiryTimer = undefined;
    this.state.set(null);
    browserStorage.remove(STORAGE_KEY);
    if (redirect) void this.router.navigateByUrl('/login');
  }

  private persist(response: AuthResponse): void {
    this.setState({
      token: response.accessToken,
      user: response.user,
      expiresAt: Date.now() + response.expiresInSeconds * 1000,
    });
  }

  private setState(value: StoredAuth): void {
    this.state.set(value);
    browserStorage.set(STORAGE_KEY, JSON.stringify(value));
    this.scheduleExpiry(value.expiresAt);
  }

  private scheduleExpiry(expiresAt: number): void {
    clearTimeout(this.expiryTimer);
    const delay = Math.min(Math.max(expiresAt - Date.now(), 0), MAX_TIMER_DELAY);
    this.expiryTimer = setTimeout(() => {
      if (this.isAuthenticated()) {
        // Timer capped at MAX_TIMER_DELAY: the token is still valid, check again later.
        this.scheduleExpiry(expiresAt);
        return;
      }
      void this.router.navigate(['/login'], { queryParams: { reason: 'expired' } });
    }, delay);
  }

  private readStored(): StoredAuth | null {
    try {
      const raw = browserStorage.get(STORAGE_KEY);
      if (!raw) return null;
      const value = JSON.parse(raw) as Partial<StoredAuth>;
      if (isStoredAuth(value)) return value;
    } catch {
      // Corrupted JSON: fall through and discard it.
    }
    browserStorage.remove(STORAGE_KEY);
    return null;
  }
}
