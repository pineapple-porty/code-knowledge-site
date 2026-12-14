"use client";

import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { renderSnccs } from "@/lib/snccs";

const SAMPLE = `SNCCS v0.2 demo - edit me!

Hello, this text is outside any function.

bold(900, {"this text is bold"})

let name = "SNCCS"
italic({’’formatted: <name>’’})

color(#1565c0, {"colored text"})

iterator(12, 2, "num", {"growing"})
color(char_pos * 12, 80, 220, {"per-character color"})

let total = add(5, 10)
fontSize(24, {’’5 + 10 = <total>’’})

bold(fontSize(28, {"nesting: bold over larger text"}))

divide(1, 0)
bold(700, {"errors are reported, then execution continues"})`;

export default function SnccsEditorPage() {
  const [code, setCode] = useState(SAMPLE);
  const result = useMemo(() => renderSnccs(code), [code]);

  const download = () => {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "document.snccs";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "2rem 1.5rem" }}>
      <h1 style={{ fontSize: "1.5rem", marginTop: 0 }}>SNCCS editor</h1>
      <p style={{ color: "#444" }}>
        Write SNCCS v0.2 on the left, see it rendered live on the right, and download your work as a{" "}
        <code>.snccs</code> file. Nothing is stored anywhere; it all runs in your browser. See the{" "}
        <a href="/snccs">examples page</a> or the <a href="/">site home</a>.
      </p>
      <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "center", marginBottom: "1rem" }}>
        <button onClick={download} style={{ padding: "0.5rem 1rem", cursor: "pointer" }}>Download .snccs</button>
        <button onClick={() => setCode(SAMPLE)} style={{ padding: "0.5rem 1rem", cursor: "pointer" }}>Load example</button>
        <button onClick={() => setCode("")} style={{ padding: "0.5rem 1rem", cursor: "pointer" }}>Clear</button>
      </div>
      <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          style={{ flex: "1 1 320px", minHeight: "420px", fontFamily: "monospace", fontSize: "0.9rem", padding: "0.75rem", boxSizing: "border-box" }}
        />
        <div style={{ flex: "1 1 320px", minHeight: "420px", border: "1px solid #ddd", padding: "0.75rem", lineHeight: 1.6, overflowWrap: "anywhere" }}>
          {result.segments.map((seg, i) => (
            <span key={i} style={seg.style as CSSProperties}>
              {seg.text}
            </span>
          ))}
          {result.segments.length === 0 && <span style={{ color: "#999" }}>Nothing to show yet.</span>}
        </div>
      </div>
      {result.errors.length > 0 && (
        result.errors.length === 1 ? (
          <pre style={{ marginTop: "1rem", color: "#9e1313", fontFamily: "monospace", fontSize: "0.75rem", whiteSpace: "pre-wrap" }}>
            {result.errors[0]}
          </pre>
        ) : (
          <details open style={{ marginTop: "1rem", color: "#9e1313", fontFamily: "monospace", fontSize: "0.75rem" }}>
            <summary style={{ cursor: "pointer" }}>Errors ({result.errors.length})</summary>
            {result.errors.map((error, i) => (
              <pre key={i} style={{ whiteSpace: "pre-wrap" }}>{error}</pre>
            ))}
          </details>
        )
      )}
      {result.warnings.length > 0 && (
        <div style={{ marginTop: "0.5rem", color: "#9a6b00", fontSize: "0.8rem" }}>
          {result.warnings.join(" · ")}
        </div>
      )}
    </main>
  );
}