-- MetaDeals4U: least-privilege database accounts (MariaDB). FOR OWNER REVIEW. Not executed by anyone yet.
--
-- Replace the placeholders before running, in phpMyAdmin > SQL (or hPanel > Databases), as the account that owns the database:
--   <DB_NAME>         the application database (staging first, production only after staging passes)
--   <HOST>            the host the app connects from; on Hostinger the app uses 127.0.0.1 (see docs/security/INFRASTRUCTURE_RUNBOOKS.md)
--   <APP_USER>        NEW runtime account, e.g. u123456789_app
--   <MIGRATION_USER>  NEW account used only by the owner when applying migrations
--   Passwords: generate 24+ random characters in your password manager. Do NOT paste them into chat, into Git, or into this file.
--
-- Why these rights are enough (evidence in docs/security/DATABASE_SECURITY.md): the application only reads and writes rows. A DML-only user
-- ran the whole database-backed test suite on a disposable database and was refused CREATE and DROP. Tables are only created by migrations.
--
-- Roll back with docs/security/sql/rollback-least-privilege-mariadb.sql. Take a backup first (docs/security/BACKUP_RESTORE_PROCEDURE.md).

-- 1. Runtime account: rows only. No CREATE, ALTER, DROP, INDEX, REFERENCES, TRIGGER, EVENT, FILE, GRANT OPTION, SUPER.
CREATE USER IF NOT EXISTS '<APP_USER>'@'<HOST>' IDENTIFIED BY '<GENERATE_A_LONG_RANDOM_PASSWORD>';
GRANT SELECT, INSERT, UPDATE, DELETE ON `<DB_NAME>`.* TO '<APP_USER>'@'<HOST>';

-- 2. Migration account: structure changes, used by the owner only for the minutes a migration runs. Never put it in the application's environment.
CREATE USER IF NOT EXISTS '<MIGRATION_USER>'@'<HOST>' IDENTIFIED BY '<GENERATE_A_DIFFERENT_LONG_RANDOM_PASSWORD>';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES ON `<DB_NAME>`.* TO '<MIGRATION_USER>'@'<HOST>';

FLUSH PRIVILEGES;

-- 3. Check what was granted (expect exactly the lists above).
SHOW GRANTS FOR '<APP_USER>'@'<HOST>';
SHOW GRANTS FOR '<MIGRATION_USER>'@'<HOST>';

-- 4. Then, in hPanel > Node.js > Environment variables, change DATABASE_URL to use <APP_USER> and redeploy. Do this AFTER the checks below pass.

-- 5. Proof, run while connected as <APP_USER> (for example with the mariadb command line). Each statement marked "must fail" has to fail with
--    error 1142 (command denied); the others must work. If a "must fail" statement succeeds, stop and tell the developer.
--    SELECT COUNT(*) FROM `Deal`;                              -- must work
--    CREATE TABLE `zz_privilege_probe` (id INT);               -- must fail (1142)
--    ALTER TABLE `Deal` ADD COLUMN `zz_probe` INT;             -- must fail (1142)
--    DROP TABLE `_prisma_migrations`;                          -- must fail (1142)
--    GRANT ALL ON `<DB_NAME>`.* TO '<APP_USER>'@'<HOST>';      -- must fail (1045 or 1044)
--    Then open the site, sign in, post a comment, vote, and open a deal page: all must still work.
