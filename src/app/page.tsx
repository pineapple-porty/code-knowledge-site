import Link from "next/link";
import type { CSSProperties } from "react";
import { renderSnccs } from "@/lib/snccs";

const DEMO = `let site = "SNCCS"

bold(900, {"Simple Non-Cascading Color Script"})

color(#1565c0, {''welcome to <site> v0.2''})

iterator(10, 2, "n", {"iterating "})

color(char_pos * 18, 90, 200, {"per-character color"})

fontSize(20, {if(greaterThan(add(2, 2), 3), {"2 + 2 is greater than 3"}, {"math is broken"})})`;

export default function Home() {
  const demo = renderSnccs(DEMO);
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "4rem 1.5rem" }}>
      <h1 style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>Code Knowledge Site</h1>
      <p style={{ color: "#444" }}>
        Home of <strong>SNCCS</strong> (Simple Non-Cascading Color Script v0.2), a text-styling language specified
        in <a href="https://github.com/pineapple-porty/code-knowledge-site/blob/main/docs/snccs-spec.md">docs/snccs-spec.md</a>.
        Live examples of the whole language are at <Link href="/snccs">/snccs</Link>, and you can write and download
        your own files in the <Link href="/snccs/editor">SNCCS editor</Link>. Everything runs in your browser and
        nothing is saved to a database.
      </p>
      <h2 style={{ fontSize: "1.1rem", marginTop: "2rem" }}>Live SNCCS demo</h2>
      <pre style={{ background: "#1e1e1e", color: "#d4d4d4", padding: "0.75rem 1rem", fontSize: "0.8rem", overflowX: "auto", margin: "0 0 0.5rem" }}>
        {DEMO}
      </pre>
      <div style={{ border: "1px solid #ddd", padding: "1rem", lineHeight: 1.6, overflowWrap: "anywhere" }}>
        {demo.segments.map((seg, i) => (
          <span key={i} style={seg.style as CSSProperties}>
            {seg.text}
          </span>
        ))}
      </div>
      {demo.errors.length > 0 && (
        <pre style={{ color: "#9e1313", fontSize: "0.75rem", whiteSpace: "pre-wrap" }}>{demo.errors.join("\n\n")}</pre>
      )}
      <p style={{ marginTop: "1.5rem" }}>
        <Link href="/snccs">See every SNCCS feature with live examples &rarr;</Link>
        <br />
        <Link href="/snccs/editor">Open the SNCCS editor &rarr;</Link>
      </p>
      <h2 style={{ fontSize: "1.1rem", marginTop: "2.5rem" }}>Also here: SpecialScript</h2>
      <p style={{ color: "#444" }}>
        The site previously hosted <strong>SpecialScript</strong>, a smaller markup language for styled text. Its
        editor still works at <Link href="/editor">/editor</Link>.
      </p>
    </main>
  );
}