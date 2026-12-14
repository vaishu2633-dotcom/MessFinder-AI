import type { UserRole } from '../context/authContextDef';

const VALID_ROLES: ReadonlySet<string> = new Set([
  'student',
  'owner',
  'pending_owner',
  'rejected_owner',
  'admin',
]);

export function isValidUserRole(role?: string | null): role is UserRole {
  return Boolean(role && VALID_ROLES.has(role));
}

/**
 * Returns the exact trusted home path for a database role.
 * Never defaults unknown or missing roles to /admin.
 */
export function getRoleDestination(role?: string | null): string | null {
  switch (role) {
    case 'student':
      return '/dashboard';
    case 'owner':
      return '/owner';
    case 'pending_owner':
      return '/owner/pending';
    case 'rejected_owner':
      return '/owner/rejected';
    case 'admin':
      return '/admin';
    default:
      return null;
  }
}

export function getRoleLabel(role?: string | null): string {
  switch (role) {
    case 'student':
      return 'Student Dashboard';
    case 'owner':
      return 'Owner Dashboard';
    case 'pending_owner':
      return 'Pending Approval';
    case 'rejected_owner':
      return 'Application Status';
    case 'admin':
      return 'Admin Dashboard';
    default:
      return 'Account Status';
  }
}

/**
 * Validates that a redirect query parameter stays within allowed routes for that portal.
 */
export function sanitizePortalRedirect(
  rawRedirect: string | null,
  portal: 'student' | 'owner' | 'admin'
): string {
  const fallback =
    portal === 'admin' ? '/admin' : portal === 'owner' ? '/owner' : '/dashboard';

  if (!rawRedirect || !rawRedirect.startsWith('/') || rawRedirect.startsWith('//')) {
    return fallback;
  }

  if (portal === 'student') {
    if (rawRedirect.startsWith('/admin') || rawRedirect.startsWith('/owner')) {
      return '/dashboard';
    }
    return rawRedirect;
  }

  if (portal === 'owner') {
    if (rawRedirect.startsWith('/admin') || !rawRedirect.startsWith('/owner')) {
      return '/owner';
    }
    return rawRedirect;
  }

  // Admin portal may only redirect within /admin
  return rawRedirect.startsWith('/admin') ? rawRedirect : '/admin';
}
