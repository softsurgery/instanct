-- =============================================================================
-- Migration: V1_31__add_title_column_to_sessions.sql
-- Description: Expand phase - prepare `sessions` for single-table inheritance
--              (`AppSessionEntity`) and add nullable `title`, `latitude`, and
--              `longitude` columns. Existing sessions keep `title` = NULL and
--              fall back to objectives in the frontend.
-- =============================================================================

SET @has_type = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'sessions'
      AND COLUMN_NAME = 'type'
);

SET @sql_type = IF(
    @has_type = 0,
    'ALTER TABLE `sessions` ADD COLUMN `type` varchar(255) NOT NULL DEFAULT ''AppSessionEntity'' AFTER `id`',
    'SELECT 1'
);
PREPARE stmt FROM @sql_type;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_title = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'sessions'
      AND COLUMN_NAME = 'title'
);

SET @sql_title = IF(
    @has_title = 0,
    'ALTER TABLE `sessions` ADD COLUMN `title` varchar(255) NULL DEFAULT NULL AFTER `sessionType`',
    'SELECT 1'
);
PREPARE stmt FROM @sql_title;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_latitude = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'sessions'
      AND COLUMN_NAME = 'latitude'
);

SET @sql_latitude = IF(
    @has_latitude = 0,
    'ALTER TABLE `sessions` ADD COLUMN `latitude` double NULL DEFAULT NULL AFTER `title`',
    'SELECT 1'
);
PREPARE stmt FROM @sql_latitude;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_longitude = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'sessions'
      AND COLUMN_NAME = 'longitude'
);

SET @sql_longitude = IF(
    @has_longitude = 0,
    'ALTER TABLE `sessions` ADD COLUMN `longitude` double NULL DEFAULT NULL AFTER `latitude`',
    'SELECT 1'
);
PREPARE stmt FROM @sql_longitude;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
