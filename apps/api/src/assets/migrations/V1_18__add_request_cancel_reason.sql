SET @col_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'requests'
      AND COLUMN_NAME = 'cancelReason'
);
SET @add_col_sql = IF(@col_exists = 0, 'ALTER TABLE `requests` ADD COLUMN `cancelReason` text NULL', 'SELECT 1');
PREPARE stmt FROM @add_col_sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
