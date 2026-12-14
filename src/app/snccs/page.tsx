"use client";

import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { renderSnccs } from "@/lib/snccs";

const SECTIONS: { title: string; blurb: string; code: string }[] = [
  {
    title: "Renderable content: {}",
    blurb: 'Curly braces mark content for rendering. Functions take the content as their final argument. Text outside functions renders unstyled.',
    code: `Hello

bold(900, {"Hello"})

italic({"world"})`,
  },
  {
    title: "Literal and formatted strings",
    blurb: 'Literal strings use "" or curly quotes and are never variable-substituted. Formatted strings use single curly quotes and support <name> substitution.',
    code: `let name = "SNCCS"

"plain literal"

bold(700, {"literal with styling"})

italic({''formatted: <name>''})`,
  },
  {
    title: "Variables: let and const",
    blurb: "let declares a mutable variable, const an immutable one. Types are inferred automatically; annotations are not allowed.",
    code: `let X = 5
const Y = 10
let label = "score"

bold(X * 10 + 100, {"X times styling"})
color(#1565c0, {label})`,
  },
  {
    title: "Typography",
    blurb: "The typography functions of the Full registry: weight, style, decoration, spacing, transforms and more.",
    code: `bold(300, {"light"})
bold(900, {"black"})
italic({"italic"})
underline({"underlined"})
strikethrough({"struck"})
overline({"overlined"})
fontSize(28, {"28px"})
font("monospace", {"monospace"})
letterSpacing(6, {"spaced"})
wordSpacing(14, {"wide words"})
lineHeight(2, {"tall line height"})
textTransform(uppercase, {"shout"})
smallCaps({"small caps"})
superscript({"super"})  subscript({"sub"})`,
  },
  {
    title: "Color and appearance",
    blurb: "Colors can be hex literals (#FF0000) or built with rgb/rgba/hsl/hsla/hex. Filters, shadows and gradients are supported where the CSS backend allows.",
    code: `color(#e53935, {"red"})
color(rgb(21, 101, 192), {"rgb blue"})
color(hsl(120, 60%, 40%), {"hsl green"})
background(#fff3e0, {"highlighted"})
opacity(0.5, {"half opacity"})
textShadow(2, 2, 2, #999999, {"shadowed"})
glow(#ff9800, 1, {"glow"})
gradient([#ff0000, #0000ff], 90, {"gradient"})`,
  },
  {
    title: "Alignment and layout",
    blurb: "Alignment, direction, wrapping and box-model functions.",
    code: `align(center, {"centered"})
align(right, {"right aligned"})
direction(rtl, {"mirrored direction"})
width(200, {"fixed width that wraps onto more than one line"})
padding(8, 12, 8, 12, {"padded box"})`,
  },
  {
    title: "Structure",
    blurb: "Structural operations organize content.",
    code: `paragraph({"a paragraph of text"})
newline()
divider(200, #cccccc)
quote({"a quotation"})
code("let X = 5", "snccs")  inlineCode({"inlineCode()"})
list([group({"one"}), group({"two"}), group({"three"})])`,
  },
  {
    title: "Mathematics (identical in every tier)",
    blurb: "The complete standard mathematical function set. Results are interpolated into styled text via formatted strings.",
    code: `let a = add(5, 10)
let b = power(2, 8)
let c = round(divide(22, 7))
let d = clamp(150, 0, 100)
let e = lerp(0, 100, 0.25)
let f = sqrt(144)
let g = max(3, 9)

bold(fontSize(22, {''add= <a> power= <b> round= <c>''}))
fontSize(22, {''clamp= <d> lerp= <e> sqrt= <f> max= <g>''})`,
  },
  {
    title: "Conditionals and logic",
    blurb: "if, comparisons and boolean operators are ordinary command functions.",
    code: `let n = 7

fontSize(20, {if(greaterThan(n, 5), {"n is big"}, {"n is small"})})
fontSize(20, {''isEven= ''})
fontSize(20, {toString(isEven(n))})
fontSize(20, {'' and= ''})
fontSize(20, {toString(and(greaterThan(n, 1), lessThan(n, 10)))})`,
  },
  {
    title: "Color mathematics",
    blurb: "Color values can be computed: mixed, lightened, rotated and complemented.",
    code: `let base = #3f51b5

color(mixColor(#ff0000, #0000ff, 0.5), {"mixed"})
color(lighten(base, 0.3), {"lighter"})
color(darken(base, 0.3), {"darker"})
color(complement(base), {"complement"})`,
  },
  {
    title: "String processing",
    blurb: "Analysis and transformation functions from section 9.11.",
    code: `let s = "  Hello SNCCS  "

bold({''length= ''})
bold({toString(length(trim(s)))})
italic({'' words= ''})
italic({toString(wordCount(trim(s)))})
underline({uppercase(trim(s))})
underline({replace("a-b-c", "-", "+")})`,
  },
  {
    title: "Iteration and per-character processing",
    blurb: "iterator(start, step, symbol, content) processes content one character at a time and binds the symbol. Styling arguments that mention char_pos, char or the iterator symbol are re-evaluated for every character.",
    code: `iterator(12, 2, "num", {"growing"})`,
  },
  {
    title: "Per-character color",
    blurb: "When an argument references per-character variables, it is evaluated once per character. Built-in per-character variables: char_pos, char, char_code, total_chars.",
    code: `color(char_pos * 14, 80, 220, {"this text is colored per character"})
fontSize(16 + sin(char_pos) * 8, {"wavy size"})`,
  },
  {
    title: "Variable copies: @ and $",
    blurb: "@X creates a mutable temporary copy and $X an immutable copy inside a call; originals are never modified and copies are discarded when the call finishes.",
    code: `let V = 42

bold($V, {"the immutable copy"})
italic(@V, {"the mutable copy"})`,
  },
  {
    title: "Errors, warnings and debugging",
    blurb: "By default errors are reported with file, line, character position and message, then the runtime skips the operation and continues. Warnings are distinguishable from errors.",
    code: `warning("this is only a warning")
debug(typeOf(5))

divide(1, 0)
bold(700, {"execution continues after the error"})`,
  },
  {
    title: "Runtime and output",
    blurb: "Utility functions describe the runtime and its capabilities.",
    code: `fontSize(20, {''version= ''})
fontSize(20, {version()})
fontSize(20, {platform()})`,
  },
];

function Result({ code }: { code: string }) {
  const result = useMemo(() => renderSnccs(code), [code]);
  return (
    <div>
      <div style={{ border: "1px solid #ddd", padding: "0.75rem 1rem", lineHeight: 1.9, overflowWrap: "anywhere", background: "#fff" }}>
        {result.segments.map((seg, i) => (
          <span key={i} style={seg.style as CSSProperties}>
            {seg.text}
          </span>
        ))}
      </div>
      {result.errors.length > 0 && (
        result.errors.length === 1 ? (
          <pre style={{ color: "#9e1313", fontSize: "0.75rem", whiteSpace: "pre-wrap", margin: "0.5rem 0 0" }}>
            {result.errors[0]}
          </pre>
        ) : (
          <details open style={{ color: "#9e1313", fontSize: "0.75rem", margin: "0.5rem 0 0" }}>
            <summary style={{ cursor: "pointer" }}>Errors ({result.errors.length})</summary>
            {result.errors.map((error, i) => (
              <pre key={i} style={{ whiteSpace: "pre-wrap" }}>{error}</pre>
            ))}
          </details>
        )
      )}
      {result.warnings.length > 0 && (
        <div style={{ color: "#9a6b00", fontSize: "0.75rem", marginTop: "0.5rem" }}>
          {result.warnings.join(" · ")}
        </div>
      )}
    </div>
  );
}

function Block({ section }: { section: (typeof SECTIONS)[number] }) {
  return (
    <section style={{ marginBottom: "2.5rem" }}>
      <h2 style={{ fontSize: "1.2rem", marginBottom: "0.25rem" }}>{section.title}</h2>
      <p style={{ color: "#444", marginTop: 0 }}>{section.blurb}</p>
      <pre style={{ background: "#1e1e1e", color: "#d4d4d4", padding: "0.75rem 1rem", fontSize: "0.8rem", overflowX: "auto", margin: "0 0 0.5rem" }}>
        {section.code}
      </pre>
      <Result code={section.code} />
    </section>
  );
}

export default function SnccsExamplesPage() {
  return (
    <main style={{ maxWidth: 860, margin: "0 auto", padding: "3rem 1.5rem" }}>
      <h1 style={{ fontSize: "1.8rem", marginTop: 0 }}>SNCCS examples</h1>
      <p style={{ color: "#444" }}>
        Live examples of every part of <strong>Simple Non-Cascading Color Script (SNCCS) v0.2</strong>, rendered in your
        browser by this site&rsquo;s Small/Medium-tier runtime. The full language specification is in{" "}
        <a href="https://github.com/pineapple-porty/code-knowledge-site/blob/main/docs/snccs-spec.md">docs/snccs-spec.md</a>,
        and you can experiment in the <a href="/snccs/editor">SNCCS editor</a> or the{" "}
        <a href="/">site home</a>.
      </p>
      {SECTIONS.map((s) => (
        <Block key={s.title} section={s} />
      ))}
    </main>
  );
}
