-- =============================================================================
-- Migration: V1_22__add_application_version_control_configuration.sql
-- Description: Add application version control configuration params
-- =============================================================================

-- Ensure the application configuration namespace exists
INSERT INTO `configuration-namespace` (`id`, `name`, `description`, `userId`)
SELECT 'application', 'application', 'application configuration', NULL
WHERE NOT EXISTS (
    SELECT 1 FROM `configuration-namespace` WHERE `id` = 'application' OR `name` = 'application'
);

-- Ensure id is 'application' for the application namespace if previously assigned a UUID
UPDATE `configuration-namespace`
SET `id` = 'application'
WHERE `name` = 'application' AND `userId` IS NULL AND `id` != 'application';

-- Insert version.ios.minVersion parameter if not already present
INSERT INTO `configuration-param` (
    `name`,
    `description`,
    `namespaceId`,
    `variant`,
    `value`,
    `options`,
    `schema`
)
SELECT
    'version.ios.minVersion',
    'Minimum supported iOS app version (semver X.Y.Z)',
    'application',
    'string',
    '1.0.0',
    NULL,
    NULL
WHERE NOT EXISTS (
    SELECT 1 FROM `configuration-param`
    WHERE `namespaceId` = 'application' AND `name` = 'version.ios.minVersion'
);

-- Insert version.android.minVersion parameter if not already present
INSERT INTO `configuration-param` (
    `name`,
    `description`,
    `namespaceId`,
    `variant`,
    `value`,
    `options`,
    `schema`
)
SELECT
    'version.android.minVersion',
    'Minimum supported Android app version (semver X.Y.Z)',
    'application',
    'string',
    '1.0.0',
    NULL,
    NULL
WHERE NOT EXISTS (
    SELECT 1 FROM `configuration-param`
    WHERE `namespaceId` = 'application' AND `name` = 'version.android.minVersion'
);

-- Insert version.ios.storeUrl parameter if not already present
INSERT INTO `configuration-param` (
    `name`,
    `description`,
    `namespaceId`,
    `variant`,
    `value`,
    `options`,
    `schema`
)
SELECT
    'version.ios.storeUrl',
    'Apple App Store URL for Instanct iOS app (e.g. https://apps.apple.com/app/id...)',
    'application',
    'string',
    '',
    NULL,
    NULL
WHERE NOT EXISTS (
    SELECT 1 FROM `configuration-param`
    WHERE `namespaceId` = 'application' AND `name` = 'version.ios.storeUrl'
);

-- Insert version.android.storeUrl parameter if not already present
INSERT INTO `configuration-param` (
    `name`,
    `description`,
    `namespaceId`,
    `variant`,
    `value`,
    `options`,
    `schema`
)
SELECT
    'version.android.storeUrl',
    'Google Play Store URL for Instanct Android app',
    'application',
    'string',
    'https://play.google.com/store/apps/details?id=com.instanct.instanctma',
    NULL,
    NULL
WHERE NOT EXISTS (
    SELECT 1 FROM `configuration-param`
    WHERE `namespaceId` = 'application' AND `name` = 'version.android.storeUrl'
);
