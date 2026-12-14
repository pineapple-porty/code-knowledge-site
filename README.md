# Code Site Proper

A Next.js 15 site featuring two small text languages:

- **SpecialScript** (\`.ss\` files) — a small markup language for styled, programmable text.
- **SNCCS** (\`.snccs\` files) — Simple Non-Cascading Color Script v0.2, a Domain-Specific Language for styling and processing text, specified in [docs/snccs-spec.md](docs/snccs-spec.md).

## Development

Use Node.js 20.9 or newer. Install dependencies, then run `npm run dev`.

Run `npm run typecheck` to check TypeScript and `npm run build` to create a static export in `out/`.

## SpecialScript (\`.ss\` files)

A SpecialScript document is plain text processed entirely in the browser. Nothing is stored on a server.

- `{"text"}` — literal text shown on screen
- `"text"` — plain string, also shown as-is
- \`'text {expr}'\` — processed text: `{expr}` interpolates variables and math
- `{ chunk chunk ... }` — visible text built from a mix of strings, nested calls, and variables
- `name(args, TEXT)` — function call; the **last argument** is always the text being styled
- `# comment` — everything from `#` to the end of the line is ignored
- Expressions support `+ - * / ^` and parentheses, e.g. `bigtext((2+3)*9, {"text"})`
- Variables: `$name = value` defines a global; use `{'{name}'}`-style interpolation or bare names in braces
- `@VAR` reads a global as a per-call clone; `$VAR` as a shared constant
- Nesting: `underline({ bigtext(45,{"hi"}) })` — outer styles apply over inner output

Per-character variables (a function run on a list of characters executes once per character):
`char_pos`, `char`, `char_code`, `total_chars`.

Built-in globals: `R`, `G`, `B` (255 each), `PI`, `E`.

Built-in functions: `bigtext`, `smalltext`, `color`, `rainbow`, `bold`, `italic`, `underline`,
`strikethrough`, `font`, `spacing`, `width`, `align`, `upper`, `lower`, `repeat`.

### Nesting, variables, and the grammar

- `{ ... }` is the universal visible-text container: it can hold literal strings, processed strings, nested calls, and variables, mixed freely: `{"score: " bigtext(45,{"BIG"}) " done"}`
- Nesting: `underline({ bigtext(45,{"hi"}) })` applies the outer style over the inner output; per-character functions map over the flattened text
- Variables: `$name = value` or `@name = value` defines a global; interpolate with `{'total: {name}'}` or use bare in braces: `{"n is " n}`. `@VAR` is a per-call clone, `$VAR` a shared constant
- The full grammar, including syntax reserved for iterators, custom functions, libraries, animation, and conditionals, is in [docs/specialscript-grammar.md](docs/specialscript-grammar.md)

Example:

```
bigtext(45,{"this text is large"})
color(char_pos*12, 100, 255, {"this is a rainbow"})
underline({ bigtext(24,{"nested and underlined"}) })
$cat = "Mr. Whiskers"
{'this is a {cat} with styling'}
```

Open `/editor` on the deployed site to write and download \`.ss\` files. Samples: `/example.ss` and `/kooky.ss`.
The full grammar lives in [docs/specialscript-grammar.md](docs/specialscript-grammar.md).

## SNCCS (\`.snccs\` files)

[SNCCS v0.2](docs/snccs-spec.md) is a rendering DSL: functions take renderable content `{"..."}` as their final
argument, variables are declared with `let`/`const` with automatic type inference, formatted strings use
`’’…<name>…’’`, and every implementation tier provides the identical standard mathematical function set.

```
bold(900, {"Hello"})
let X = 5
color(#1565c0, {’’X is <X>’’})
iterator(12, 2, "num", {"growing"})
```

- Live examples of the whole language: `/snccs`
- SNCCS editor: `/snccs/editor`
- Runtime: `src/lib/snccs.ts` (Small/Medium tier, CSS backend)
- Specification: [docs/snccs-spec.md](docs/snccs-spec.md)

## Deploying to Vercel

Static-export Next.js app; Vercel supports it natively. Import the repo at https://vercel.com/new — no configuration needed.
