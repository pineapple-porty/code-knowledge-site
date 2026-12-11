"use client";

import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { renderProgram, type Segment } from "@/lib/specialscript";

const SAMPLE = `# SpecialScript demo — edit me!
{"Welcome to SpecialScript"}

bigtext(45,{"this text is large"})

color(char_pos*12, 100, 255, {"this is a rainbow"})

rainbow({"premade rainbow text"})

align(center, bold({"centered and bold"}))

'5 * 4 = {5*4} and PI is about {@PI}'

# variables can be defined and interpolated
$cat = "Mr. Whiskers"
{'this is a {cat} with styling'}

# nesting: styles apply over styles
bold({ bigtext(28,{"nested styling"}) })
rainbow({ bigtext(24,{"rainbow over bold"}) })

font("monospace", spacing(4,{"spaced out code"}))

upper({"shout this"})

# everything after a # is a comment
`;

function SegmentView({ seg, i }: { seg: Segment; i: number }) {
  return (
    <span key={i} style={seg.style as CSSProperties}>
      {seg.text}
    </span>
  );
}

export default function EditorPage() {
  const [code, setCode] = useState(SAMPLE);
  const result = useMemo(() => renderProgram(code), [code]);

  const download = () => {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "document.ss";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "2rem 1.5rem" }}>
      <h1 style={{ fontSize: "1.5rem", marginTop: 0 }}>SpecialScript editor</h1>
      <p style={{ color: "#444" }}>
        Write SpecialScript on the left, see it rendered live on the right, and download your work as a .ss file.
        Nothing is stored anywhere; it all runs in your browser. <a href="/example.ss">Download the example file</a>, read the{" "}
        <a href="https://github.com/pineapple-porty/code-knowledge-site/blob/main/docs/specialscript-grammar.md">grammar</a>, or{" "}
        <a href="/">go back home</a>.
      </p>
      <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "center", marginBottom: "1rem" }}>
        <button onClick={download} style={{ padding: "0.5rem 1rem", cursor: "pointer" }}>
          Download .ss
        </button>
        <button onClick={() => setCode(SAMPLE)} style={{ padding: "0.5rem 1rem", cursor: "pointer" }}>
          Load example
        </button>
        <button onClick={() => setCode("")} style={{ padding: "0.5rem 1rem", cursor: "pointer" }}>
          Clear
        </button>
      </div>
      <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          style={{ flex: "1 1 320px", minHeight: "420px", fontFamily: "monospace", fontSize: "0.9rem", padding: "0.75rem", boxSizing: "border-box" }}
        />
        <div
          style={{
            flex: "1 1 320px",
            minHeight: "420px",
            border: "1px solid #ddd",
            padding: "0.75rem",
            lineHeight: 1.6,
            overflowWrap: "anywhere",
          }}
        >
          {result.segments.map((seg, i) => (
            <SegmentView key={i} seg={seg} i={i} />
          ))}
          {result.segments.length === 0 && <span style={{ color: "#999" }}>Nothing to show yet.</span>}
        </div>
      </div>
      {result.errors.length > 0 && (
        <div style={{ marginTop: "1rem", color: "#9e1313", fontFamily: "monospace", fontSize: "0.85rem" }}>
          {result.errors.map((err, i) => (
            <div key={i}>{err}</div>
          ))}
        </div>
      )}
    </main>
  );
}
