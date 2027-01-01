import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, Role } from './auth.service';

/** Needs a signed-in user; optional `data.roles` limits which roles may open the route. */
export const authGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService); const router = inject(Router);
  const u = auth.user();
  if (!u) return router.createUrlTree(['/login']);
  const roles = route.data['roles'] as Role[] | undefined;
  return !roles || roles.includes(u.role) ? true : router.createUrlTree([auth.home()]);
};
