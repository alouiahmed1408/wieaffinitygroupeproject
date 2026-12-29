import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Api } from './api';

export const authGuard: CanActivateFn = (_route, state) => {
  const api = inject(Api);
  const router = inject(Router);
  return api.isLoggedIn() ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
