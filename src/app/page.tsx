import Link from "next/link";
import { renderProgram } from "@/lib/specialscript";

const DEMO = `bigtext(32,{"SpecialScript"})
rainbow({"text processing, per character"})
'2 + 2 = {2+2} and the bigtext above is 32px'`;

export default function Home() {
  const demo = renderProgram(DEMO);
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "4rem 1.5rem" }}>
      <h1 style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>Code Knowledge Site</h1>
      <p style={{ color: "#444" }}>
        Home of two small text languages. <strong>SpecialScript</strong> is a markup language for styled, programmable
        text: write \`.ss\` files in the <Link href="/editor">SpecialScript editor</Link>, preview them live, and
        download them. <strong>SNCCS</strong> (Simple Non-Cascading Color Script v0.2) is a rendering DSL specified in{" "}
        <a href="https://github.com/pineapple-porty/code-knowledge-site/blob/main/docs/snccs-spec.md">docs/snccs-spec.md</a>,
        with live examples of the whole language at <Link href="/snccs">/snccs</Link> and its own{" "}
        <Link href="/snccs/editor">SNCCS editor</Link>. Everything runs in your browser and nothing is saved to a
        database.
      </p>
      <h2 style={{ fontSize: "1.1rem", marginTop: "2rem" }}>Live demo</h2>
      <div style={{ border: "1px solid #ddd", padding: "1rem", lineHeight: 1.6, overflowWrap: "anywhere" }}>
        {demo.segments.map((seg, i) => (
          <span key={i} style={seg.style}>
            {seg.text}
          </span>
        ))}
      </div>
      <p style={{ marginTop: "1.5rem" }}>
        <Link href="/editor">Open the SpecialScript editor &rarr;</Link>
        <br />
        <Link href="/snccs">See the SNCCS examples &rarr;</Link>
      </p>
    </main>
  );
}