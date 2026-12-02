import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { adminGuard } from '../guards/admin.guard';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { errorInterceptor } from '../interceptors/error.interceptor';
import { AuthService, jwtExpiry } from './auth.service';

function fakeJwt(expSeconds: number): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=/g, '');
  return `${b64({ alg: 'none' })}.${b64({ exp: expSeconds })}.sig`;
}

const user = { id: '1', name: 'Asha', username: 'asha', roles: ['ROLE_STAFF'] };

describe('Auth', () => {
  let http: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  const login = (token: string) => {
    auth.login({ username: 'asha', password: 'pw' }).subscribe();
    http.expectOne(`${environment.apiUrl}/auth/login`).flush({ accessToken: token, user });
  };

  it('reads the expiry claim from a JWT', () => {
    expect(jwtExpiry(fakeJwt(2000000000))).toBe(2000000000 * 1000);
    expect(jwtExpiry('garbage')).toBeNull();
  });

  it('stores the session after login and exposes the user and roles', () => {
    login(fakeJwt(Math.floor(Date.now() / 1000) + 600));
    expect(auth.isAuthenticated()).toBeTrue();
    expect(auth.user()?.name).toBe('Asha');
    expect(auth.hasAnyRole(['STAFF'])).toBeTrue();
    expect(auth.hasAnyRole(['ADMIN'])).toBeFalse();
  });

  it('treats an expired token as signed out', () => {
    login(fakeJwt(Math.floor(Date.now() / 1000) - 10));
    expect(auth.isAuthenticated()).toBeFalse();
    expect(auth.token()).toBeNull();
  });

  it('attaches the bearer token to API calls only', () => {
    login(fakeJwt(Math.floor(Date.now() / 1000) + 600));
    const client = TestBed.inject(HttpClient);
    client.get(`${environment.apiUrl}/admin/properties`).subscribe();
    client.get('https://example.com/other').subscribe();
    expect(http.expectOne(`${environment.apiUrl}/admin/properties`).request.headers.get('Authorization')).toMatch(/^Bearer /);
    expect(http.expectOne('https://example.com/other').request.headers.has('Authorization')).toBeFalse();
  });

  it('signs out and redirects when an admin call returns 401', () => {
    login(fakeJwt(Math.floor(Date.now() / 1000) + 600));
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    TestBed.inject(HttpClient).get(`${environment.apiUrl}/admin/customers`).subscribe({ error: () => undefined });
    http.expectOne(`${environment.apiUrl}/admin/customers`).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isAuthenticated()).toBeFalse();
    expect(navigate).toHaveBeenCalled();
  });

  describe('adminGuard', () => {
    const run = (roles?: string[]) =>
      TestBed.runInInjectionContext(() =>
        adminGuard({ data: roles ? { roles } : {} } as never, { url: '/admin/settings' } as never),
      );

    it('redirects anonymous users to the login page', () => {
      const result = run() as { toString(): string };
      expect(result.toString()).toContain('/admin/login');
      expect(result.toString()).toContain('returnUrl');
    });

    it('allows authenticated staff and blocks admin-only routes for staff', () => {
      login(fakeJwt(Math.floor(Date.now() / 1000) + 600));
      expect(run()).toBeTrue();
      expect((run(['ADMIN']) as { toString(): string }).toString()).toContain('/admin/dashboard');
    });
  });
});
