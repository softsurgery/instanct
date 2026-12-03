-- =============================================================================
-- Migration: V1_23__allow_duplicate_ref_param_label.sql
-- Description: Drop unique index on ref-param.label to allow duplicate labels
-- =============================================================================

-- Drop unique index on label if it exists
SET @label_idx = (
    SELECT INDEX_NAME
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'ref-param'
      AND COLUMN_NAME = 'label'
      AND NON_UNIQUE = 0
    LIMIT 1
);
SET @drop_label_idx_sql = IF(@label_idx IS NOT NULL, CONCAT('ALTER TABLE `ref-param` DROP INDEX `', @label_idx, '`'), 'SELECT 1');
PREPARE stmt_drop_label_idx FROM @drop_label_idx_sql;
EXECUTE stmt_drop_label_idx;
DEALLOCATE PREPARE stmt_drop_label_idx;
