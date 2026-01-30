import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { TokenService } from '../services/token.service';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const tokenService = inject(TokenService);
  const authService = inject(AuthService);

  const token = tokenService.get();

  // Check if token is expired before making the request
  if (token && tokenService.isTokenExpired()) {
    // Token is expired, logout and redirect to login
    authService.logout();
    return throwError(() => new Error('Token expired'));
  }

  if (token) {
    const clonedRequest = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
    return next(clonedRequest).pipe(
      catchError((error) => {
        // Handle 401 Unauthorized responses (token expired or invalid)
        if (error.status === 401) {
          // Token is invalid or expired, logout and redirect to login
          authService.logout();
        }
        return throwError(() => error);
      }),
    );
  }

  return next(req);
};
