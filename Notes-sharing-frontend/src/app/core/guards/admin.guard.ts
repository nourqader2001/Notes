import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const AdminGuard: CanActivateFn = (route, state) => {
  // Injections
  const authService = inject(AuthService);
  const router = inject(Router);

  // If user is already logged in, redirect to dashboard
  if (authService.isLoggedIn()) {
    router.navigate(['/notes']);
    return false;
  }

  // Allow access to auth routes if not logged in
  return true;
};

