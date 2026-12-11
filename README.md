# Code Site Proper

A clean Next.js 15 starting point, configured for static export (deployable on Vercel).

## Development

Use Node.js 20.9 or newer. Install dependencies, then run `npm run dev`.

Run `npm run typecheck` to check TypeScript and `npm run build` to create a static export in `out/`.

## Deploying to Vercel

The site is a static-export Next.js app, which Vercel supports natively. No configuration file is needed.

1. Go to https://vercel.com/new
2. Import the `pineapple-porty/code-knowledge-site` repository
3. Vercel will auto-detect Next.js. Framework preset: **Next.js**. Build command: `next build`. Output: handled automatically (static export to `out/`).
4. Click **Deploy**.

Notes:

- `engines.node` in `package.json` requires Node 20.9+, which matches Vercel's default runtime.
- There is no `package-lock.json`, so Vercel will run `npm install` on build. Committing a lockfile later makes builds more deterministic.
- The Replit-specific settings in `next.config.ts` (`allowedDevOrigins`, the webpack client fallbacks) do not affect Vercel builds.
