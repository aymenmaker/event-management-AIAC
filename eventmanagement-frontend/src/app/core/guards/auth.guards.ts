import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { Role } from '../models/api.models';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  return auth.isAuthenticated()
    ? true
    : inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isAuthenticated() ? inject(Router).parseUrl(auth.dashboardUrl()) : true;
};
export const roleGuard: CanActivateFn = (route) => {
  const expected = route.data['role'] as Role | undefined;
  const auth = inject(AuthService);
  return expected && auth.hasRole(expected) ? true : inject(Router).parseUrl('/forbidden');
};
export const landingGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return inject(Router).parseUrl(auth.isAuthenticated() ? auth.dashboardUrl() : '/login');
};
