-- =============================================================================
-- Migration: V1_32__default_user_bio_to_empty_string.sql
-- Description: Expand phase - backfill NULL `users.bio` values to empty string.
--              `bio` stays a NULLable `text` column without a SQL expression
--              DEFAULT so this migration stays compatible across MySQL and
--              MariaDB versions and during blue/green cutover. New writes
--              default `bio` to '' in `UserEntity`.
-- =============================================================================

UPDATE `users`
SET `bio` = ''
WHERE `bio` IS NULL;
