-- =============================================================================
-- Migration: V1_26__reset_user_devices_and_connection_history.sql
-- Description: Clear legacy duplicated user_devices and user_connection_history
--              records so all users re-register with real SHA-256 device
--              fingerprints and fresh connection sessions.
-- =============================================================================

-- Detach any bug/feedback references cleanly before removing device records
UPDATE `bugs` SET `deviceId` = NULL WHERE `deviceId` IS NOT NULL;
UPDATE `feedback` SET `deviceId` = NULL WHERE `deviceId` IS NOT NULL;

-- Mark any open connections as disconnected, then remove all connection history
UPDATE `user_connection_history`
SET `disconnectedAt` = COALESCE(`disconnectedAt`, NOW())
WHERE `disconnectedAt` IS NULL;

DELETE FROM `user_connection_history`;

-- Remove all legacy device records
DELETE FROM `user_devices`;
