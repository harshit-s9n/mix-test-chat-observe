import pool from './db';

/**
 * Permission checking and management utilities
 * Extracted from case management backend
 */

export interface Permission {
  id: number;
  resource: string;
  action: string;
  description: string;
}

/**
 * Role utility functions
 */
const ROLE_IDS = {
  SUPER_USER: 1,
  ADMIN: 2,
} as const;

const ADMIN_ROLE_NAMES = [
  'admin',
  'administrator',
  'super_user',
  'super user',
  'superuser',
] as const;

function isAdminRoleName(roleName: string | undefined | null): boolean {
  if (!roleName) return false;
  const normalized = roleName.toLowerCase().trim();
  return ADMIN_ROLE_NAMES.some((adminRole) => normalized === adminRole);
}

export function isAdminRole(
  role_id: number | undefined | null,
  role_name?: string | undefined | null
): boolean {
  if (role_name) {
    return isAdminRoleName(role_name);
  }
  return role_id === ROLE_IDS.ADMIN || role_id === ROLE_IDS.SUPER_USER;
}

/**
 * Check if a user has a specific permission
 */
export async function checkPermission(
  userId: string | number,
  resource: string,
  action: string
): Promise<boolean> {
  try {
    const userIdStr = String(userId);

    // Check if user is admin
    const userResult = await pool.query(
      'SELECT u.role_id, r.role as role_name FROM users u LEFT JOIN roles r ON u.role_id = r.id WHERE u.id = $1',
      [userIdStr]
    );

    if (
      userResult.rows.length > 0 &&
      isAdminRole(userResult.rows[0].role_id, userResult.rows[0].role_name)
    ) {
      return true;
    }

    const result = await pool.query('SELECT check_user_permission($1, $2, $3) as has_permission', [
      userIdStr,
      resource,
      action,
    ]);
    return result.rows[0]?.has_permission || false;
  } catch (error) {
    console.error('[Permissions] Error checking permission:', error);
    return false;
  }
}

/**
 * Get all permissions for a user
 */
export async function getUserPermissions(userId: string | number): Promise<any[]> {
  try {
    const userIdStr = String(userId);

    const userResult = await pool.query(
      'SELECT u.role_id, r.role as role_name FROM users u LEFT JOIN roles r ON u.role_id = r.id WHERE u.id = $1',
      [userIdStr]
    );

    if (
      userResult.rows.length > 0 &&
      isAdminRole(userResult.rows[0].role_id, userResult.rows[0].role_name)
    ) {
      const allPermissions = await pool.query(
        `SELECT 
          resource,
          action,
          description,
          TRUE as has_permission,
          'admin_role' as permission_source
         FROM permissions
         ORDER BY resource, action`
      );
      return allPermissions.rows;
    }

    const result = await pool.query(
      `SELECT 
        resource,
        action,
        description,
        has_permission,
        permission_source
       FROM user_permissions_view
       WHERE user_id = $1
       ORDER BY resource, action`,
      [userIdStr]
    );
    return result.rows;
  } catch (error) {
    console.error('[Permissions] Error getting user permissions:', error);
    return [];
  }
}

/**
 * Get all permissions for a role
 */
export async function getRolePermissions(roleId: number): Promise<any[]> {
  try {
    const result = await pool.query(
      `SELECT 
        p.id as permission_id,
        p.resource,
        p.action,
        p.description,
        COALESCE(rp.granted, FALSE) as granted
       FROM permissions p
       LEFT JOIN role_permissions rp ON rp.permission_id = p.id AND rp.role_id = $1
       ORDER BY p.resource, p.action`,
      [roleId]
    );
    return result.rows;
  } catch (error) {
    console.error('[Permissions] Error getting role permissions:', error);
    return [];
  }
}

/**
 * Get all available permissions
 */
export async function getAllPermissions(): Promise<Permission[]> {
  try {
    const result = await pool.query('SELECT * FROM permissions ORDER BY resource, action');
    return result.rows;
  } catch (error) {
    console.error('[Permissions] Error getting all permissions:', error);
    return [];
  }
}
