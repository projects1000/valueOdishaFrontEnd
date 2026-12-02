import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { Role } from '../models/auth.model';
import { NotifyService } from '../services/notify.service';

export const STAFF_ROLES: Role[] = ['ADMIN', 'STAFF'];

/**
 * Client-side route protection only. The Spring Boot API must independently
 * authorise every admin endpoint.
 */
export const adminGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const notify = inject(NotifyService);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/admin/login'], { queryParams: { returnUrl: state.url } });
  }
  const roles = (route.data['roles'] as Role[] | undefined) ?? STAFF_ROLES;
  if (auth.hasAnyRole(roles)) return true;

  if (auth.hasAnyRole(STAFF_ROLES)) {
    notify.error('You do not have permission to open that page.');
    return router.createUrlTree(['/admin/dashboard']);
  }
  auth.clear();
  return router.createUrlTree(['/admin/login']);
};
