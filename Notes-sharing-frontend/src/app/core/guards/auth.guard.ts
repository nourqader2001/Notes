import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

export const AuthGuard: CanActivateFn = (route, state) => {
  // Injections
  const authService = inject(AuthService);
  const router = inject(Router);

  // Add log here: Log the URL being accessed
  console.log('AuthGuard triggered for URL:', state.url);

  // Check if user is logged in
  if (authService.isLoggedIn()) {
    // Add log here: Log if user is logged in
    console.log('User is logged in, allowing access');
    return true;
  } else {
    // Allow access to public routes like register (for new users)
    const currentPath = state.url;
    if (currentPath === '/register' || currentPath.startsWith('/register/')) {
      // Add log here: Log if allowing registration
      console.log('Allowing access to registration page');
      return true;
    }
    
    // Add log here: Log if redirecting
    console.log('Redirecting to login');
    // If not logged in and not on a public route, redirect to login
    router.navigate(['/login'], {
      queryParams: { returnUrl: state.url },
    });
    return false;
  }
};