# Database security (MariaDB on Hostinger, Prisma 7)

## Facts
- Staging and the intended production database are MariaDB 11.x through the Prisma MariaDB adapter. A Postgres schema also exists but is not deployed.
- **MariaDB has no row-level security.** Isolation between users is enforced only by the application: every customer-owned query includes the owner in its `where` clause (`{id, customerId}` for submissions; `authorId` for forum edits; thread participants for direct messages). This was reviewed by reading code and is **not** backed by database policies.
- All raw SQL (`src/server/analytics/queries.ts`, `rollup.ts`) uses tagged, parameterised templates; identifiers are hard-coded literals. No `$queryRawUnsafe` or string-built SQL was found in application code.
- Sensitive fields: staff `passwordHash`, `totpSecretEncrypted` (AES-256-GCM), recovery-code hashes, session token hashes, setup/reset token hashes; customer `passwordHash`, email, name, date of birth, sex, location; direct-message bodies; moderation reports. No public serializer selects password or secret fields (reviewed).
- Foreign keys on customer data use `Restrict`, so a customer row cannot be hard-deleted while records reference it. There is no deletion route yet (held).

## Not verified (not visible from source)
- Which database user the app connects as and its privileges. Because migrations run with the same URL today, it probably has DDL rights.
- Whether Remote MySQL rules are still open; who can reach port 3306.
- Backup encryption, retention and a tested restore. Hostinger takes daily backups; **a restore has not been tested.**

## Recommended (held; see `HOLD_FOR_OWNER_APPROVAL.md`)
1. Create two users in hPanel: a runtime user with SELECT, INSERT, UPDATE, DELETE on the app database only, and a migration user used only when deploying. Put the runtime user in `DATABASE_URL`.
2. Remove Remote MySQL rules when not migrating.
3. Test a restore of the daily backup into a scratch database and record the date.
4. Keep `ADMIN` actions that read personal data audited (the audit log is append-only through the API).

## Least-privilege accounts (prepared 27 Nov 2026, not executed)
- `sql/least-privilege-mariadb.sql` creates a runtime account (SELECT, INSERT, UPDATE, DELETE on the app database only) and a separate migration account (adds CREATE, ALTER, DROP, INDEX, REFERENCES) that is never placed in the app's environment. The owner applies migrations by hand in phpMyAdmin today, which already fits: the app needs no structure rights.
- `sql/rollback-least-privilege-mariadb.sql`: the fastest rollback is putting the old `DATABASE_URL` back; the old account is never touched. The script also drops the two new accounts.
- Proof steps are in the forward script (a "must fail" list with error 1142, then sign in, comment, vote and open a deal).
- Evidence the app needs nothing more: on 13 Nov a DML-only account ran the database-backed suite on a disposable database and was refused CREATE and DROP (`PRODUCTION_LAUNCH_TRACKER.md` item 2). **Not repeated on 27 Nov**: the local database account cannot create users, and Docker images were not downloaded without approval. The 27 Nov full run used the normal local account.
- Raw SQL: 38 `$queryRaw` call sites, all tagged templates (`Prisma.sql`/`$queryRaw\`...\``) with values bound; identifiers come from fixed helpers. No `$queryRawUnsafe` in application code (only in generated client text).
- Connection settings that need the owner: TLS for remote connections only matters while Remote MySQL rules exist (the app connects to `127.0.0.1` on the same server); pool and connection limits use the adapter defaults (not tuned or verified on Hostinger).
- The test database `metadeals_test` was migrated from 20 to 33 migrations on 27 Nov 2026 to run the full suite. It is disposable; no development, staging or production database was changed.

## Migrations
The five migrations added in this project (analytics, submissions, forum, profile avatar, direct messages) only add tables and columns. They were applied to staging on 13 Nov 2026 after approval. This security work adds **no** schema change.
