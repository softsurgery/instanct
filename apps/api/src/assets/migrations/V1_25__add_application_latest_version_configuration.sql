-- =============================================================================
-- Migration: V1_25__add_application_latest_version_configuration.sql
-- Description: Add application latest version configuration params (expand)
-- =============================================================================

-- Ensure the application configuration namespace exists
INSERT INTO `configuration-namespace` (`id`, `name`, `description`, `userId`)
SELECT 'application', 'application', 'application configuration', NULL
WHERE NOT EXISTS (
    SELECT 1 FROM `configuration-namespace` WHERE `id` = 'application' OR `name` = 'application'
);

-- Insert version.ios.latestVersion parameter if not already present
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
    'version.ios.latestVersion',
    'Latest available iOS app version (semver X.Y.Z)',
    'application',
    'string',
    '1.0.0',
    NULL,
    NULL
WHERE NOT EXISTS (
    SELECT 1 FROM `configuration-param`
    WHERE `namespaceId` = 'application' AND `name` = 'version.ios.latestVersion'
);

-- Insert version.android.latestVersion parameter if not already present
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
    'version.android.latestVersion',
    'Latest available Android app version (semver X.Y.Z)',
    'application',
    'string',
    '1.0.0',
    NULL,
    NULL
WHERE NOT EXISTS (
    SELECT 1 FROM `configuration-param`
    WHERE `namespaceId` = 'application' AND `name` = 'version.android.latestVersion'
);
