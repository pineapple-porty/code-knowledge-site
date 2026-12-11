# SpecialScript Grammar (v2)

SpecialScript is a small, client-side markup language for styled, programmable text.
This document is the normative grammar. Syntax marked **reserved** is planned but not
yet implemented; using it today produces a clear "unknown" error rather than silent
misbehavior.

## Program structure

```
Document   := Statement*
Statement  := ContentBlock | TextString | Call | Assignment | Comment
ContentBlock := "{" Body "}"
Body       := (String | Call | Variable)*
TextString := String
Call       := Identifier "(" ArgumentList? ")"
ArgumentList := Expression ("," Expression)*
Assignment := VariablePrefix Identifier "=" Expression
VariablePrefix := "@" | "$"
Comment    := "#" ... end of line
```

## Strings and text

| Form | Meaning |
| --- | --- |
| `{"..."}` | literal text, shown exactly as written |
| `"..."` | literal text (bare string statement) |
| `'...'` | processed text: every `{expression}` inside is evaluated and interpolated |
| `{ chunk chunk ... }` | visible text built from a mix of strings, nested calls, and variables |

Examples:

```
{"as is but with styling"}
{'this is a {catvariable} with styling'}
{"score: " bigtext(45,{"BIG"}) " done"}
```

## Expressions

```
Expression := Additive
Additive   := Multiplicative (("+" | "-") Multiplicative)*
Multiplicative := Power (("*" | "/") Power)*
Power      := Unary ("^" Power)?          // right-associative
Unary      := ("-" | "+") Unary | Primary
Primary    := Number | String | ContentBlock | Variable | "(" Expression ")"
Variable   := ("@" | "$")? Identifier
```

- Numbers are decimal; arithmetic is floating point with `NaN`/\u221e clamped to 0 and division by zero yielding 0.
- A bare identifier that is not a defined variable evaluates to its own name as text (bare-word arguments: `align(center, ...)`).
- `@VAR` reads global VAR as a per-call clone (a snapshot scoped to that call). `$VAR` reads it as a shared constant. Assignments (`$x = 5`, `@x = 5`) define globals usable by all three forms.
- Built-in globals: `R`, `G`, `B` (255 each), `PI`, `E`.
- Built-in per-character variables, bound when a function runs per character: `char_pos`, `char`, `char_code`, `total_chars`.

## Calls and nesting

The **last argument** of a call is always the content being styled. Content can be a
string, a bare expression, or a ContentBlock, which makes nesting uniform:

```
underline({ bigtext(45,{"hi"}) })        // underline applied over bigtext's output
rainbow({ bold({"colors"}) })            // per-character color over bold text
repeat(3,{ {"echo "} bold({"me"}) })     // repetition over mixed content
```

Outer styles merge over inner styles (outer wins on conflicts). Functions marked
per-character (`color`, `rainbow`) map over every character of the flattened content.

## Built-in functions

`bigtext`, `smalltext`, `color`, `rainbow`, `bold`, `italic`, `underline`,
`strikethrough`, `font`, `spacing`, `width`, `align`, `upper`, `lower`, `repeat`.

## Reserved for future versions (not yet implemented)

- **Iterators:** `each(name, collection, { body })` and block-form `for` loops, so
  content can be generated programmatically. `repeat` is the current special case.
- **Custom per-script functions:** `func name(param, ...) { body }` with parameter
  substitution inside the body; `return`-less, text-producing only.
- **Libraries:** `use "filename.ss"` to import another document's functions and
  constants into scope.
- **Animation:** `animate(kind, seconds, { body })` producing CSS animation styles,
  plus `@keyframes`-style user-defined animation blocks.
- **Conditionals:** `if (expression) { body }`.

These keywords are chosen so they cannot collide with the existing grammar: an
identifier followed by `{` is never valid today, and `each`/`func`/`use`/`animate`/`if`
are not built-in functions, so adopting them later is a strict extension.
