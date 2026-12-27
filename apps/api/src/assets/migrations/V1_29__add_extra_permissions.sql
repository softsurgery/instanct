-- =============================================================================
-- Migration: V1_29__add_extra_permissions.sql
-- Description: Add granular permissions for existing endpoints and grant them
--              to the Admin role (expand-and-contract, additive & idempotent).
-- =============================================================================

INSERT IGNORE INTO `permissions` (`id`, `label`, `description`)
VALUES
    ('APPROVE_USER', 'APPROVE_USER', 'Can approve User'),
    ('DISAPPROVE_USER', 'DISAPPROVE_USER', 'Can disapprove User'),
    ('UPDATE_USER_MAP_CONFIGURATION', 'UPDATE_USER_MAP_CONFIGURATION', 'Can update User map configuration'),
    ('DUPLICATE_ROLE', 'DUPLICATE_ROLE', 'Can duplicate Role'),
    ('READ_PERMISSION_EVALUATION', 'READ_PERMISSION_EVALUATION', 'Can read Permission Evaluation configuration'),
    ('UPDATE_PERMISSION_EVALUATION', 'UPDATE_PERMISSION_EVALUATION', 'Can update Permission Evaluation configuration'),
    ('READ_SYSTEM_STORAGE', 'READ_SYSTEM_STORAGE', 'Can read system storage driver info'),
    ('UPDATE_BUG_STATUS', 'UPDATE_BUG_STATUS', 'Can update Bug status'),
    ('UPDATE_EXPERIMENTAL_MAP_FLAGS', 'UPDATE_EXPERIMENTAL_MAP_FLAGS', 'Can update Experimental Map flags'),
    ('MANAGE_EXPERIMENTAL_MAP_USERS', 'MANAGE_EXPERIMENTAL_MAP_USERS', 'Can manage Experimental Map users');

INSERT INTO `role_permissions` (`roleId`, `permissionId`)
SELECT 'Admin', p.`id`
FROM `permissions` p
LEFT JOIN `role_permissions` rp
  ON rp.`roleId` = 'Admin' AND rp.`permissionId` = p.`id`
WHERE rp.`id` IS NULL
  AND p.`id` IN (
    'APPROVE_USER',
    'DISAPPROVE_USER',
    'UPDATE_USER_MAP_CONFIGURATION',
    'DUPLICATE_ROLE',
    'READ_PERMISSION_EVALUATION',
    'UPDATE_PERMISSION_EVALUATION',
    'READ_SYSTEM_STORAGE',
    'UPDATE_BUG_STATUS',
    'UPDATE_EXPERIMENTAL_MAP_FLAGS',
    'MANAGE_EXPERIMENTAL_MAP_USERS'
  )
  AND p.`deletedAt` IS NULL;
