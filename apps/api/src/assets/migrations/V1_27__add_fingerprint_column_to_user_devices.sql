-- =============================================================================
-- Migration: V1_27__add_fingerprint_column_to_user_devices.sql
-- Description: Replace legacy `macAddress` column on `user_devices` with
--              `fingerprint` (varchar(255) NOT NULL).
-- =============================================================================

SET @has_fingerprint = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'user_devices'
      AND COLUMN_NAME = 'fingerprint'
);

SET @has_mac = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'user_devices'
      AND COLUMN_NAME = 'macAddress'
);

-- Case 1: Only macAddress exists -> rename macAddress to fingerprint
SET @sql = IF(
    @has_fingerprint = 0 AND @has_mac > 0,
    'ALTER TABLE `user_devices` CHANGE COLUMN `macAddress` `fingerprint` varchar(255) NOT NULL',
    'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Case 2: Both exist -> backfill fingerprint, make it NOT NULL, drop macAddress
SET @sql_backfill = IF(
    @has_fingerprint > 0 AND @has_mac > 0,
    'UPDATE `user_devices` SET `fingerprint` = `macAddress` WHERE (`fingerprint` IS NULL OR `fingerprint` = '''') AND `macAddress` IS NOT NULL',
    'SELECT 1'
);
PREPARE stmt FROM @sql_backfill;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql_drop_mac = IF(
    @has_fingerprint > 0 AND @has_mac > 0,
    'ALTER TABLE `user_devices` MODIFY COLUMN `fingerprint` varchar(255) NOT NULL, DROP COLUMN `macAddress`',
    'SELECT 1'
);
PREPARE stmt FROM @sql_drop_mac;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
