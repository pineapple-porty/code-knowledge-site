---
name: Next build and dev preview
description: Avoid stale or missing webpack chunks when validating the static export while the managed Next preview is running.
---

When running a production `next build` for this app, restart the managed Next development workflow before relying on the preview.

**Why:** The build and dev server share `.next` output. A build during an active preview caused missing webpack chunks and HTTP 500 responses until the workflow restarted.

**How to apply:** If a production build is needed during development, restart the web workflow afterward and confirm the preview routes respond successfully.
