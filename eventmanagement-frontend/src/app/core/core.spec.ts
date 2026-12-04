import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { mapApiError } from './api/api-error';
import { AuthService } from './auth/auth.service';
import { authGuard, landingGuard, roleGuard } from './guards/auth.guards';
import { authInterceptor } from './interceptors/auth.interceptor';
import { AuthResponse, User } from './models/api.models';

const user: User = {
  id: 1,
  firstName: 'Test',
  lastName: 'Member',
  fullName: 'Test Member',
  email: 'test@aiac.ma',
  role: 'MEMBER',
  enabled: true,
};
const response: AuthResponse = {
  user,
  accessToken: 'test-token',
  tokenType: 'Bearer',
  expiresInSeconds: 3600,
};

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('stores authentication after login without decoding the JWT', async () => {
    const result = firstValueFrom(service.login({ email: 'test@aiac.ma', password: 'password' }));
    http.expectOne(`${environment.apiUrl}/auth/login`).flush(response);
    await expect(result).resolves.toEqual(response);
    expect(service.token()).toBe('test-token');
    expect(service.user()).toEqual(user);
  });
  it('clears authentication on logout', async () => {
    const result = firstValueFrom(service.login({ email: 'test@aiac.ma', password: 'password' }));
    http.expectOne(`${environment.apiUrl}/auth/login`).flush(response);
    await result;
    service.logout(false);
    expect(service.authenticated()).toBe(false);
    expect(localStorage.getItem('aiac.auth')).toBeNull();
  });
  it('does not fail when no token is stored', () => {
    expect(service.token()).toBeNull();
    expect(service.authenticated()).toBe(false);
  });
});

describe('invalid stored session', () => {
  it('is removed without crashing the service', () => {
    localStorage.setItem('aiac.auth', '{invalid-json');
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideRouter([])] });
    expect(() => TestBed.inject(AuthService)).not.toThrow();
    expect(TestBed.inject(AuthService).authenticated()).toBe(false);
    expect(localStorage.getItem('aiac.auth')).toBeNull();
  });
  it('rejects a legacy user without a role', () => {
    localStorage.setItem(
      'aiac.auth',
      JSON.stringify({ token: 'old-token', user: { id: 1 }, expiresAt: Date.now() + 60000 }),
    );
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideRouter([])] });
    expect(TestBed.inject(AuthService).authenticated()).toBe(false);
    expect(localStorage.getItem('aiac.auth')).toBeNull();
  });
});

describe('authInterceptor', () => {
  it('adds the Bearer header to API requests', async () => {
    localStorage.setItem(
      'aiac.auth',
      JSON.stringify({ token: 'safe-token', user, expiresAt: Date.now() + 60000 }),
    );
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    const client = TestBed.inject(HttpClient);
    const http = TestBed.inject(HttpTestingController);
    const pending = firstValueFrom(client.get(`${environment.apiUrl}/rooms`));
    const request = http.expectOne(`${environment.apiUrl}/rooms`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer safe-token');
    request.flush([]);
    await pending;
    http.verify();
  });
});

describe('route guards', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideRouter([])] });
  });
  it('authGuard redirects an anonymous visitor', () => {
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as never, { url: '/member/dashboard' } as never),
    );
    expect(result).toBeInstanceOf(UrlTree);
  });
  it('roleGuard accepts the matching role', () => {
    localStorage.setItem(
      'aiac.auth',
      JSON.stringify({ token: 'token', user, expiresAt: Date.now() + 60000 }),
    );
    const result = TestBed.runInInjectionContext(() =>
      roleGuard({ data: { role: 'MEMBER' } } as never, {} as never),
    );
    expect(result).toBe(true);
  });
});

describe('session expiry', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem(
      'aiac.auth',
      JSON.stringify({ token: 'token', user, expiresAt: Date.now() + 60000 }),
    );
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideRouter([])] });
  });
  afterEach(() => vi.useRealTimers());

  it('ends the session and returns to login when the token expires', () => {
    const auth = TestBed.inject(AuthService);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    expect(auth.authenticated()).toBe(true);

    vi.advanceTimersByTime(60000);

    expect(auth.authenticated()).toBe(false);
    expect(localStorage.getItem('aiac.auth')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { reason: 'expired' } });
  });

  it('authGuard rejects a session that expired while the timer was delayed', () => {
    const auth = TestBed.inject(AuthService);
    expect(auth.authenticated()).toBe(true);
    // Move the clock without running timers, as after the device wakes from sleep.
    vi.setSystemTime(Date.now() + 61000);

    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as never, { url: '/member/dashboard' } as never),
    );

    expect(result).toBeInstanceOf(UrlTree);
    expect(auth.authenticated()).toBe(false);
  });
});

describe('landing guard', () => {
  function destination(storedUser?: User): string {
    localStorage.clear();
    if (storedUser)
      localStorage.setItem(
        'aiac.auth',
        JSON.stringify({ token: 'token', user: storedUser, expiresAt: Date.now() + 60000 }),
      );
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideRouter([])] });
    return TestBed.inject(Router).serializeUrl(
      TestBed.runInInjectionContext(() => landingGuard({} as never, {} as never)) as UrlTree,
    );
  }
  it('sends an anonymous visitor to login', () => expect(destination()).toBe('/login'));
  it('sends an ADMIN to the admin dashboard', () =>
    expect(destination({ ...user, role: 'ADMIN' })).toBe('/admin/dashboard'));
  it('sends a MEMBER to the member dashboard', () =>
    expect(destination(user)).toBe('/member/dashboard'));
});

describe('mapApiError', () => {
  it('maps backend validation and field errors', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {
        timestamp: '2026-01-01',
        status: 400,
        error: 'Bad Request',
        code: 'VALIDATION_FAILED',
        message: 'Données invalides',
        path: '/api/reservations',
        fieldErrors: { requestedRoomType: 'Le type de salle est obligatoire' },
      },
    });
    expect(mapApiError(error)).toEqual({
      status: 400,
      code: 'VALIDATION_FAILED',
      message: 'Données invalides',
      fieldErrors: { requestedRoomType: 'Le type de salle est obligatoire' },
    });
  });
  it('maps unreachable backend', () => {
    expect(mapApiError(new HttpErrorResponse({ status: 0 })).code).toBe('BACKEND_UNREACHABLE');
  });
});
