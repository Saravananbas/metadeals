-- MetaDeals4U: roll back the least-privilege change. FOR OWNER REVIEW. Not executed by anyone yet.
-- Use this only if the site misbehaves after DATABASE_URL was switched to the runtime account.
--
-- Fastest rollback (no SQL needed): in hPanel > Node.js > Environment variables put the PREVIOUS DATABASE_URL back and redeploy.
-- The previous account is never changed or removed by the forward script, so this always works. Keep its password until the new setup has run clean for a week.
--
-- Only if you also want to remove the two new accounts (placeholders as in least-privilege-mariadb.sql):
REVOKE ALL PRIVILEGES, GRANT OPTION FROM '<APP_USER>'@'<HOST>';
REVOKE ALL PRIVILEGES, GRANT OPTION FROM '<MIGRATION_USER>'@'<HOST>';
DROP USER IF EXISTS '<APP_USER>'@'<HOST>';
DROP USER IF EXISTS '<MIGRATION_USER>'@'<HOST>';
FLUSH PRIVILEGES;

-- If a feature failed because the runtime account lacked a right, do not widen it blindly. Report the exact error text (it names the missing
-- privilege) and add only that right, for example:  GRANT <PRIVILEGE> ON `<DB_NAME>`.* TO '<APP_USER>'@'<HOST>';  then record it in DATABASE_SECURITY.md.
