import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

/** Handles expired/invalid sessions on protected API calls. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return next(req).pipe(
    catchError((err: unknown) => {
      const isApi = req.url.startsWith(environment.apiUrl);
      const isLogin = req.url.endsWith('/auth/login');
      const isAdminCall = req.url.startsWith(`${environment.apiUrl}/admin`);
      if (err instanceof HttpErrorResponse && err.status === 401 && isApi && !isLogin && isAdminCall) {
        auth.logout(router.url, 'expired');
      }
      return throwError(() => err);
    }),
  );
};
