-- =============================================================================
-- Migration: V1_32__default_user_bio_to_empty_string.sql
-- Description: Expand phase - backfill NULL `users.bio` values to empty string
--              and set the column default to '' (expression default for MySQL
--              8.0+ TEXT column). Column stays NULLable during blue/green
--              cutover so old code inserting NULL remains compatible.
--              Tightening to NOT NULL belongs in a subsequent contract migration.
-- =============================================================================

UPDATE `users`
SET `bio` = ''
WHERE `bio` IS NULL;

ALTER TABLE `users`
MODIFY COLUMN `bio` text NULL DEFAULT ('');
