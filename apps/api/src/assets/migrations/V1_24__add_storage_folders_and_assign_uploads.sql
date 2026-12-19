-- =============================================================================
-- Migration: V1_24__add_storage_folders_and_assign_uploads.sql
-- Description: Expand schema with storage_folder table and storage.folderId,
--              seed system storage folder variants, and assign existing uploads.
-- =============================================================================

-- 1. Create storage_folder table
CREATE TABLE IF NOT EXISTS `storage_folder` (
    `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    `deletedAt` datetime(6) DEFAULT NULL,
    `isDeletionRestricted` tinyint NOT NULL DEFAULT '0',
    `id` int NOT NULL AUTO_INCREMENT,
    `name` varchar(255) NOT NULL,
    `systematicName` varchar(255) DEFAULT NULL,
    `parentId` int DEFAULT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `IDX_storage_folder_systematicName` (`systematicName`),
    KEY `FK_storage_folder_parentId` (`parentId`),
    CONSTRAINT `FK_storage_folder_parentId` FOREIGN KEY (`parentId`) REFERENCES `storage_folder` (`id`) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 2. Add nullable folderId column to storage (expand-only for blue/green cutover)
SET @has_folder_id_col = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'storage'
      AND COLUMN_NAME = 'folderId'
);
SET @add_folder_id_col_sql = IF(
    @has_folder_id_col = 0,
    'ALTER TABLE `storage` ADD COLUMN `folderId` int DEFAULT NULL',
    'SELECT 1'
);
PREPARE stmt_add_folder_id_col FROM @add_folder_id_col_sql;
EXECUTE stmt_add_folder_id_col;
DEALLOCATE PREPARE stmt_add_folder_id_col;

-- 3. Add index and foreign key for storage.folderId if not already present
SET @has_folder_id_idx = (
    SELECT COUNT(*)
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'storage'
      AND COLUMN_NAME = 'folderId'
);
SET @add_folder_id_idx_sql = IF(
    @has_folder_id_idx = 0,
    'ALTER TABLE `storage` ADD KEY `FK_storage_folderId` (`folderId`)',
    'SELECT 1'
);
PREPARE stmt_add_folder_id_idx FROM @add_folder_id_idx_sql;
EXECUTE stmt_add_folder_id_idx;
DEALLOCATE PREPARE stmt_add_folder_id_idx;

SET @has_folder_id_fk = (
    SELECT COUNT(*)
    FROM information_schema.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'storage'
      AND COLUMN_NAME = 'folderId'
      AND REFERENCED_TABLE_NAME = 'storage_folder'
);
SET @add_folder_id_fk_sql = IF(
    @has_folder_id_fk = 0,
    'ALTER TABLE `storage` ADD CONSTRAINT `FK_storage_folderId` FOREIGN KEY (`folderId`) REFERENCES `storage_folder` (`id`) ON DELETE SET NULL',
    'SELECT 1'
);
PREPARE stmt_add_folder_id_fk FROM @add_folder_id_fk_sql;
EXECUTE stmt_add_folder_id_fk;
DEALLOCATE PREPARE stmt_add_folder_id_fk;

-- 4. Seed root storage folder variants
INSERT INTO `storage_folder` (`name`, `systematicName`, `parentId`)
SELECT 'System Resources', 'system-resources', NULL
WHERE NOT EXISTS (
    SELECT 1 FROM `storage_folder` WHERE `systematicName` = 'system-resources'
);

INSERT INTO `storage_folder` (`name`, `systematicName`, `parentId`)
SELECT 'Users', 'users', NULL
WHERE NOT EXISTS (
    SELECT 1 FROM `storage_folder` WHERE `systematicName` = 'users'
);

INSERT INTO `storage_folder` (`name`, `systematicName`, `parentId`)
SELECT 'Message Uploads', 'message-uploads', NULL
WHERE NOT EXISTS (
    SELECT 1 FROM `storage_folder` WHERE `systematicName` = 'message-uploads'
);

-- 5. Seed child storage folder variants under Users
SET @users_folder_id = (
    SELECT `id` FROM `storage_folder` WHERE `systematicName` = 'users' LIMIT 1
);

INSERT INTO `storage_folder` (`name`, `systematicName`, `parentId`)
SELECT 'Profile Pictures', 'user-pictures', @users_folder_id
WHERE NOT EXISTS (
    SELECT 1 FROM `storage_folder` WHERE `systematicName` = 'user-pictures'
);

INSERT INTO `storage_folder` (`name`, `systematicName`, `parentId`)
SELECT 'Cover Images', 'user-covers', @users_folder_id
WHERE NOT EXISTS (
    SELECT 1 FROM `storage_folder` WHERE `systematicName` = 'user-covers'
);

INSERT INTO `storage_folder` (`name`, `systematicName`, `parentId`)
SELECT 'User Uploads', 'user-uploads', @users_folder_id
WHERE NOT EXISTS (
    SELECT 1 FROM `storage_folder` WHERE `systematicName` = 'user-uploads'
);

-- 6. Move existing uploads into their corresponding folders (only unassigned rows)
SET @system_resources_folder_id = (
    SELECT `id` FROM `storage_folder` WHERE `systematicName` = 'system-resources' LIMIT 1
);
SET @user_pictures_folder_id = (
    SELECT `id` FROM `storage_folder` WHERE `systematicName` = 'user-pictures' LIMIT 1
);
SET @user_covers_folder_id = (
    SELECT `id` FROM `storage_folder` WHERE `systematicName` = 'user-covers' LIMIT 1
);
SET @user_uploads_folder_id = (
    SELECT `id` FROM `storage_folder` WHERE `systematicName` = 'user-uploads' LIMIT 1
);
SET @message_uploads_folder_id = (
    SELECT `id` FROM `storage_folder` WHERE `systematicName` = 'message-uploads' LIMIT 1
);

-- 6a. System resources (e.g. application-logo)
UPDATE `storage`
SET `folderId` = @system_resources_folder_id
WHERE `folderId` IS NULL
  AND `systematicName` IS NOT NULL
  AND @system_resources_folder_id IS NOT NULL;

-- 6b. User profile pictures
UPDATE `storage` s
INNER JOIN `users` u ON u.`pictureId` = s.`id`
SET s.`folderId` = @user_pictures_folder_id
WHERE s.`folderId` IS NULL
  AND @user_pictures_folder_id IS NOT NULL;

-- 6c. User cover images
UPDATE `storage` s
INNER JOIN `users` u ON u.`coverId` = s.`id`
SET s.`folderId` = @user_covers_folder_id
WHERE s.`folderId` IS NULL
  AND @user_covers_folder_id IS NOT NULL;

-- 6d. User gallery/profile uploads
UPDATE `storage` s
INNER JOIN `user_uploads` uu ON uu.`uploadId` = s.`id`
SET s.`folderId` = @user_uploads_folder_id
WHERE s.`folderId` IS NULL
  AND @user_uploads_folder_id IS NOT NULL;

-- 6e. Chat message uploads
UPDATE `storage` s
INNER JOIN `message_uploads` mu ON mu.`uploadId` = s.`id`
SET s.`folderId` = @message_uploads_folder_id
WHERE s.`folderId` IS NULL
  AND @message_uploads_folder_id IS NOT NULL;
