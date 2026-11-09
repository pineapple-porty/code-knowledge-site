# Runtime Notes

A personal hobby wiki showcasing Python and Lua topics the owner finds interesting—not a course or learning platform.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

The user describes this as “a wiki of sorts” and a hobby website to show off interesting topics. Do not frame it as lessons, a curriculum, or a teaching product. Code examples are optional demonstrations.

The existing GitHub draft was imported from `pineapple-porty/code-knowledge-site`, branch `feat/wasmoon-learning-site`. Its Next.js app is preserved in `artifacts/runtime-notes`; the artifact registration provides the development preview. Lua uses Wasmoon, not Fengari.

## User preferences

- Do only the requested work; do not recommend features or tasks.
- Tell the user when an issue arises.

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
