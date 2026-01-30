import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole, hasRolePermission, hasAnyRole } from '../models/role.model';

/**
 * Role-based authorization guard
 *
 * Usage in routes:
 * {
 *   path: 'admin',
 *   component: AdminComponent,
 *   canActivate: [RoleGuard],
 *   data: { roles: [UserRole.SuperAdmin, UserRole.CompanyAdmin] }
 * }
 *
 * Or with minimum role permission:
 * {
 *   path: 'dashboard',
 *   component: DashboardComponent,
 *   canActivate: [RoleGuard],
 *   data: { requiredRole: UserRole.CompanyAdmin } // Users with CompanyAdmin or higher can access
 * }
 */
export const RoleGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Check if user is logged in
  if (!authService.isLoggedIn()) {
    router.navigate(['/auth/login'], {
      queryParams: { returnUrl: state.url },
    });
    return false;
  }

//   const userRole = authService.getCurrentUser();
const user = authService.getCurrentUser();
const userRole = user?.role;  // get the role property (string or enum)
  if (!userRole) {
    router.navigate(['/auth/login'], {
      queryParams: { returnUrl: state.url },
    });
    return false;
  }

  const routeData = route.data || {};
  const allowedRoles = routeData['roles'] as UserRole[] | undefined;
  const requiredRole = routeData['requiredRole'] as UserRole | undefined;

  // If specific roles are required, check if user has any of them
  if (allowedRoles && allowedRoles.length > 0) {
    if (!hasAnyRole(userRole, allowedRoles)) {
      // User doesn't have required role, redirect to unauthorized or dashboard
      router.navigate(['/notes']);
      return false;
    }
    return true;
  }

  // If minimum role permission is required, check hierarchy
  if (requiredRole) {
    if (!hasRolePermission(userRole, requiredRole)) {
      // User doesn't have required permission level, redirect to dashboard
      router.navigate(['/notes']);
      return false;
    }
    return true;
  }

  // If no role requirements specified, allow access (user is logged in)
  return true;
};
