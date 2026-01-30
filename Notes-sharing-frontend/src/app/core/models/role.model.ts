/**
 * User roles in the application
 */
export enum UserRole {
  User = 'User',
  Admin = 'Admin',
//   SuperAdmin = 'SuperAdmin',
}

/**
 * Type alias for role strings
 */
export type Role = UserRole | string;

/**
 * Role hierarchy for permission checking
 * Higher number = more permissions
 */
export const RoleHierarchy: Record<UserRole, number> = {
  [UserRole.User]: 1,
  [UserRole.Admin]: 2,
//   [UserRole.SuperAdmin]: 3,
 
};

/**
 * Check if a role has at least the permissions of another role
 */
export function hasRolePermission(userRole: Role, requiredRole: UserRole): boolean {
  const userRoleLevel = RoleHierarchy[userRole as UserRole] || 0;
  const requiredRoleLevel = RoleHierarchy[requiredRole];
  return userRoleLevel >= requiredRoleLevel;
}

/**
 * Check if user has any of the specified roles
 */
export function hasAnyRole(userRole: Role, allowedRoles: UserRole[]): boolean {
  return allowedRoles.some((role) => userRole === role);
}

/**
 * Check if user has all of the specified roles
 */
export function hasAllRoles(userRole: Role, requiredRoles: UserRole[]): boolean {
  return requiredRoles.every((role) => userRole === role);
}
