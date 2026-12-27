-- =============================================================================
-- Migration: V1_30__grant_user_role_permissions.sql
-- Description: Grant standard least-privilege permissions to the User role
--              (expand-and-contract, additive & idempotent).
-- =============================================================================

INSERT INTO `role_permissions` (`roleId`, `permissionId`)
SELECT 'User', p.`id`
FROM `permissions` p
LEFT JOIN `role_permissions` rp
  ON rp.`roleId` = 'User' AND rp.`permissionId` = p.`id`
WHERE rp.`id` IS NULL
  AND p.`deletedAt` IS NULL
  AND p.`id` IN (
    'READ_USER',
    'CREATE_DEVICES',
    'READ_DEVICES',
    'UPDATE_DEVICES',
    'DELETE_DEVICES',
    'CREATE_UPLOAD',
    'READ_UPLOAD',
    'UPDATE_UPLOAD',
    'DELETE_UPLOAD',
    'READ_STORAGEFOLDER',
    'CREATE_REQUEST',
    'READ_REQUEST',
    'UPDATE_REQUEST',
    'DELETE_REQUEST',
    'CREATE_CONVERSATION',
    'READ_CONVERSATION',
    'UPDATE_CONVERSATION',
    'DELETE_CONVERSATION',
    'READ_NOTIFICATION',
    'UPDATE_NOTIFICATION',
    'DELETE_NOTIFICATION',
    'READ_SESSION',
    'DELETE_SESSION',
    'CREATE_BUG',
    'READ_BUG',
    'CREATE_FEEDBACK',
    'READ_FEEDBACK',
    'READ_REFTYPE',
    'READ_REFPARAM',
    'READ_CONTENT',
    'READ_TEMPLATE',
    'READ_CONFIGURATION',
    'READ_GEOLOCATION',
    'UPDATE_GEOLOCATION'
  );
