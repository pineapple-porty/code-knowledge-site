---
name: Publishing source and admin setup
description: Keep the separate GitHub product repository and Replit publishing source synchronized; bootstrap roles per environment.
---

Changes pushed to the separate `code-site-proper` GitHub repository do not update the Replit-published app. Port product changes into the workspace artifact before offering to publish.

**Why:** This project retained separate standalone and workspace implementations after importing the original repository. A branch push by itself leaves the live artifact unchanged.

**How to apply:** Check the deployment metadata and the two repositories before committing or promising a live change. Preserve each implementation's API conventions. Replit publishing is a separate user action.

Initial admin setup must use a server-configured, verified account email resolved in the target Clerk environment, not a development user ID copied into production. Record completed setup separately from its role so removing privileges does not trigger automatic re-granting.

**Why:** Development and production have separate account identities. Revoking a role must remain effective when the account next signs in.

**How to apply:** Do not store the configured email in memory or hard-code it in product code. Keep environment configuration server-owned and use Publish for production schema changes.
