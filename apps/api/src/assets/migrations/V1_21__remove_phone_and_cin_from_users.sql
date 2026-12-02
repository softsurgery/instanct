-- =============================================================================
-- Migration: V1_21__remove_phone_and_cin_from_users.sql
-- Description: Drop phone and cin columns and their unique indexes from users
-- =============================================================================

-- Drop unique index on phone if it exists
SET @phone_idx = (
    SELECT INDEX_NAME
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'users'
      AND COLUMN_NAME = 'phone'
    LIMIT 1
);
SET @drop_phone_idx_sql = IF(@phone_idx IS NOT NULL, CONCAT('ALTER TABLE `users` DROP INDEX `', @phone_idx, '`'), 'SELECT 1');
PREPARE stmt_drop_phone_idx FROM @drop_phone_idx_sql;
EXECUTE stmt_drop_phone_idx;
DEALLOCATE PREPARE stmt_drop_phone_idx;

-- Drop unique index on cin if it exists
SET @cin_idx = (
    SELECT INDEX_NAME
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'users'
      AND COLUMN_NAME = 'cin'
    LIMIT 1
);
SET @drop_cin_idx_sql = IF(@cin_idx IS NOT NULL, CONCAT('ALTER TABLE `users` DROP INDEX `', @cin_idx, '`'), 'SELECT 1');
PREPARE stmt_drop_cin_idx FROM @drop_cin_idx_sql;
EXECUTE stmt_drop_cin_idx;
DEALLOCATE PREPARE stmt_drop_cin_idx;

-- Drop phone column if it exists
SET @phone_col = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'users'
      AND COLUMN_NAME = 'phone'
);
SET @drop_phone_col_sql = IF(@phone_col > 0, 'ALTER TABLE `users` DROP COLUMN `phone`', 'SELECT 1');
PREPARE stmt_drop_phone_col FROM @drop_phone_col_sql;
EXECUTE stmt_drop_phone_col;
DEALLOCATE PREPARE stmt_drop_phone_col;

-- Drop cin column if it exists
SET @cin_col = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'users'
      AND COLUMN_NAME = 'cin'
);
SET @drop_cin_col_sql = IF(@cin_col > 0, 'ALTER TABLE `users` DROP COLUMN `cin`', 'SELECT 1');
PREPARE stmt_drop_cin_col FROM @drop_cin_col_sql;
EXECUTE stmt_drop_cin_col;
DEALLOCATE PREPARE stmt_drop_cin_col;
