# Code Site Proper

A Next.js 15 site featuring **SpecialScript**, a small markup language for styled, programmable text.

## Development

Use Node.js 20.9 or newer. Install dependencies, then run `npm run dev`.

Run `npm run typecheck` to check TypeScript and `npm run build` to create a static export in `out/`.

## SpecialScript (`.ss` files)

A SpecialScript document is plain text processed entirely in the browser. Nothing is stored on a server.

- `{"text"}` — literal text shown on screen (curly braces at top level)
- `"text"` — plain string, also shown as-is
- `'text {expr}'` — processed text: `{expr}` interpolates variables and math
- `name(args, {"text"})` — function call; the **last argument** is always the text being styled; the other arguments control how it renders
- `# comment` — everything from `#` to the end of the line is ignored
- Expressions support `+ - * / ^` and parentheses, e.g. `bigtext((2+3)*9, {"text"})`

Per-character variables (a function run on a list of characters executes once per character):

- `char_pos` — index of the current character
- `char` — the character itself
- `char_code` — its character code
- `total_chars` — length of the text

Variable modifiers:

- `@VAR` — reads global `VAR` as a per-call clone (a snapshot that only exists for that function call)
- `$VAR` — reads global `VAR` as a shared, static constant

Built-in globals: `R`, `G`, `B` (255 each), `PI`, `E`.

Built-in functions:

| Function | Effect |
| --- | --- |
| `bigtext(size, TEXT)` / `smalltext(size, TEXT)` | font size in px |
| `color(r, g, b, TEXT)` | per-character color; use `char_pos` for gradients/rainbows |
| `rainbow(TEXT)` | per-character rainbow |
| `bold(TEXT)`, `italic(TEXT)`, `underline(TEXT)`, `strikethrough(TEXT)` | styling |
| `font(name, TEXT)` | font family |
| `spacing(px, TEXT)` | letter spacing |
| `align(left/center/right/justify, TEXT)` | block alignment (bare words work: `align(center, ...)`) |
| `width(px, TEXT)` | max width block |
| `upper(TEXT)` / `lower(TEXT)` | case |
| `repeat(n, TEXT)` | repeats the text n times |

Example:

```
bigtext(45,{"this text is large"})
color(char_pos*12, 100, 255, {"this is a rainbow"})
align(center, bold({"centered and bold"}))
```

Open `/editor` on the deployed site to write and download `.ss` files. A ready-made sample lives at `/example.ss`.

## Deploying to Vercel

Static-export Next.js app; Vercel supports it natively. Import the repo at https://vercel.com/new — no configuration needed.

- `engines.node` requires Node 20.9+, matching Vercel's default runtime.
- There is no `package-lock.json`, so Vercel runs `npm install` on build.
- The Replit-specific settings in `next.config.ts` do not affect Vercel builds.
