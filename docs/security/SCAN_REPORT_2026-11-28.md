# Security tool scan report, 28 Nov 2026

Tools (downloaded from the official release pages, versions pinned, SHA-256 checked against the published checksum files; installed under the ignored folder `.local/tools/`, nothing installed system-wide):
Gitleaks 8.30.1, Trivy 0.76.2, Semgrep 1.187.0 (isolated Python environment). Raw reports are in `.local/scans/` (ignored; matches redacted). No credential was rotated.

## Gitleaks
- **Git history (113 commits, all branches' reachable history):** 4 findings, all reviewed, none a credential: three test constants (a fake webhook secret, a test password, a test secret string) and the temporary-password generator alphabet in `src/server/auth/service.ts`. Allow-listed by file in `.gitleaks.toml`. After that: **no leaks found**.
- **Working tree (including ignored local files):** 378 matches, all in files that are **not tracked by Git** (`.env`, `.env.staging`, `staging/env`, `.local/*`, `.next/*` build cache, `mobile/android/key.properties`, dependency files). Expected: they are local-only. Keep them out of backups you share. Not in the public repository.

## Semgrep (typescript, nextjs, owasp-top-ten, secrets rule sets; 903 files)
7 findings, each handled:
| Finding | Verdict | Action |
|---|---|---|
| AES-GCM decryption without a fixed tag length (`src/server/auth/crypto.ts`) | Real, low (tag truncation) | **Fixed**: tag length fixed to 16 bytes on encrypt and decrypt; malformed tag rejected. Existing stored secrets are 16-byte tags and keep working (auth tests pass) |
| `dangerouslySetInnerHTML` (`DealProductInfo.tsx`) | False positive: input always passes `sanitizeRichHtml` | `nosemgrep` with reason |
| http request in `scripts/dev-with-extractor.mjs` (2) | False positive: localhost development health check | `nosemgrep` with reason |
| Mutable action tags in CI (2) | Real, supply-chain | **Fixed**: actions pinned to commit SHAs |
| `.npmrc` minimum release age | Hardening hint, npm here does not support it | Rule excluded in CI, documented |
After the fixes a source scan reports **0 findings**.

## Trivy (dependencies, secrets, misconfiguration; medium and above)
- `package-lock.json`: 5 HIGH, 15 MEDIUM. HIGH: `nodemailer` 7.0.13 (4 advisories, not reachable: fixed transport and fixed fields only; fix needs a major version that `next-auth` 4 rejects) and `effect` 3.20.0 (build tooling, via Prisma; the suggested fix is a Prisma downgrade, not applied). No CRITICAL. Python and Flutter lock files: none.
- Secrets: 1, in the local ignored `.env` (an OpenAI-style key). **Not in Git.** Check that it is still wanted; rotate it if the file was ever shared.
- Misconfiguration: none.

## CI policy
Critical Trivy and npm audit findings fail the build; HIGH is reported (owner decision of 22 Nov). Gitleaks and Semgrep fail on any finding.
