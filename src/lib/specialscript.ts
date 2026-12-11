// SpecialScript: a tiny client-side text-processing markup language.
// Syntax overview:
//   {"text"}            literal text shown on screen
//   "text"              plain string, also literal
//   'text {expr}'       processed text: {expr} interpolates variables/math
//   name(args, TEXT)    function call; TEXT (the last argument) is what gets styled
//   # comment           everything from # to end of line is ignored
// Expressions support + - * / ^ and parentheses. Built-in per-character
// variables: char_pos, char, char_code, total_chars. @VAR reads a global as a
// per-call clone; $VAR reads it as a shared constant. Built-in globals:
// R, G, B (=255), PI, E.

        export interface Token {
          type: "ident" | "num" | "string" | "lbrace" | "rbrace" | "lparen" | "rparen" | "comma" | "op" | "at" | "dollar";
          value: string;
          pos: number;
          quote?: string;
        }
        class SSErr extends Error {}
        export function tokenize(src: string): Token[] {
          const tokens: Token[] = [];
          let i = 0;
          while (i < src.length) {
            const c = src[i];
            if (c === "#") { while (i < src.length && src[i] !== "\n") i++; continue; }
            if (/\s/.test(c)) { i++; continue; }
            if (c === "{") { tokens.push({ type: "lbrace", value: c, pos: i }); i++; continue; }
            if (c === "}") { tokens.push({ type: "rbrace", value: c, pos: i }); i++; continue; }
            if (c === "(") { tokens.push({ type: "lparen", value: c, pos: i }); i++; continue; }
            if (c === ")") { tokens.push({ type: "rparen", value: c, pos: i }); i++; continue; }
            if (c === ",") { tokens.push({ type: "comma", value: c, pos: i }); i++; continue; }
            if (c === "@" || c === "$") { tokens.push({ type: c === "@" ? "at" : "dollar", value: c, pos: i }); i++; continue; }
            if ("+-*/^".indexOf(c) !== -1) { tokens.push({ type: "op", value: c, pos: i }); i++; continue; }
            if (c === '"' || c === "'") {
              const quote = c; const start = i; i++;
              let s = "";
              while (i < src.length && src[i] !== quote) {
                if (src[i] === "\\" && i + 1 < src.length) { s += src[i + 1]; i += 2; }
                else { s += src[i]; i++; }
              }
              if (i >= src.length) throw new SSErr("Unterminated string starting at position " + start);
              i++;
              tokens.push({ type: "string", value: s, pos: start, quote });
              continue;
            }
            if (/[0-9]/.test(c)) {
              const start = i;
              while (i < src.length && /[0-9.]/.test(src[i])) i++;
              tokens.push({ type: "num", value: src.slice(start, i), pos: start });
              continue;
            }
            if (/[A-Za-z_]/.test(c)) {
              const start = i;
              while (i < src.length && /[A-Za-z0-9_]/.test(src[i])) i++;
              tokens.push({ type: "ident", value: src.slice(start, i), pos: start });
              continue;
            }
            throw new SSErr("Unexpected character '" + c + "' at position " + i);
          }
          return tokens;
        }
        export type Expr =
          | { kind: "num"; value: number }
          | { kind: "str"; value: string; template: boolean }
          | { kind: "var"; name: string; modifier: "" | "@" | "$" }
          | { kind: "bin"; op: string; left: Expr; right: Expr }
          | { kind: "neg"; expr: Expr };
        export type SSNode =
          | { kind: "text"; text: string; template: boolean }
          | { kind: "call"; name: string; args: Expr[]; pos: number };
        export interface ParseResult { nodes: SSNode[]; errors: string[]; }
        class TokenReader {
          toks: Token[]; i = 0; errors: string[] = [];
          constructor(toks: Token[]) { this.toks = toks; }
          peek(): Token | null { return this.i < this.toks.length ? this.toks[this.i] : null; }
          next(): Token | null { return this.i < this.toks.length ? this.toks[this.i++] : null; }
        }
        function parseAdd(r: TokenReader): Expr {
          let left = parseMul(r);
          for (;;) {
            const t = r.peek();
            if (t && t.type === "op" && (t.value === "+" || t.value === "-")) {
              r.next();
              left = { kind: "bin", op: t.value, left, right: parseMul(r) };
            } else return left;
          }
        }
        function parseMul(r: TokenReader): Expr {
          let left = parsePow(r);
          for (;;) {
            const t = r.peek();
            if (t && t.type === "op" && (t.value === "*" || t.value === "/")) {
              r.next();
              left = { kind: "bin", op: t.value, left, right: parsePow(r) };
            } else return left;
          }
        }
        function parsePow(r: TokenReader): Expr {
          const base = parseUnary(r);
          const t = r.peek();
          if (t && t.type === "op" && t.value === "^") {
            r.next();
            return { kind: "bin", op: "^", left: base, right: parsePow(r) };
          }
          return base;
        }
        function parseUnary(r: TokenReader): Expr {
          const t = r.peek();
          if (t && t.type === "op" && t.value === "-") { r.next(); return { kind: "neg", expr: parseUnary(r) }; }
          if (t && t.type === "op" && t.value === "+") { r.next(); return parseUnary(r); }
          return parsePrimary(r);
        }
        function parsePrimary(r: TokenReader): Expr {
          const t = r.next();
          if (!t) { r.errors.push("Unexpected end of input inside an expression"); return { kind: "num", value: 0 }; }
          if (t.type === "num") return { kind: "num", value: parseFloat(t.value) || 0 };
          if (t.type === "string") return { kind: "str", value: t.value, template: t.quote === "'" };
          if (t.type === "lbrace") {
            const s = r.next();
            if (!s || s.type !== "string") { r.errors.push("Expected a quoted string inside { } at position " + t.pos); return { kind: "num", value: 0 }; }
            const close = r.next();
            if (!close || close.type !== "rbrace") { r.errors.push("Expected } to close { at position " + t.pos); return { kind: "num", value: 0 }; }
            return { kind: "str", value: s.value, template: s.quote === "'" };
          }
          if (t.type === "at" || t.type === "dollar") {
            const id = r.next();
            if (!id || id.type !== "ident") { r.errors.push("Expected a variable name after " + t.value + " at position " + t.pos); return { kind: "num", value: 0 }; }
            return { kind: "var", name: id.value, modifier: t.type === "at" ? "@" : "$" };
          }
          if (t.type === "ident") {
            const nxt = r.peek();
            if (nxt && nxt.type === "lparen") r.errors.push("Function calls cannot be nested inside expressions at position " + t.pos);
            return { kind: "var", name: t.value, modifier: "" };
          }
          if (t.type === "lparen") {
            const e = parseAdd(r);
            const close = r.peek();
            if (close && close.type === "rparen") r.next();
            else r.errors.push("Missing closing ')' at position " + t.pos);
            return e;
          }
          r.errors.push("Unexpected token '" + t.value + "' at position " + t.pos);
          return { kind: "num", value: 0 };
        }
        export function parseProgram(src: string): ParseResult {
          const nodes: SSNode[] = [];
          const errors: string[] = [];
          let toks: Token[] = [];
          try { toks = tokenize(src); } catch (e: any) { errors.push(String(e.message || e)); return { nodes, errors }; }
          const r = new TokenReader(toks);
          for (;;) {
            const t = r.peek();
            if (!t) break;
            if (t.type === "lbrace") {
              r.next();
              const s = r.next();
              if (!s || s.type !== "string") { errors.push("Expected a quoted string inside { } at position " + t.pos); break; }
              const close = r.next();
              if (!close || close.type !== "rbrace") { errors.push("Expected } to close { at position " + t.pos); break; }
              nodes.push({ kind: "text", text: s.value, template: s.quote === "'" });
              continue;
            }
            if (t.type === "string") { r.next(); nodes.push({ kind: "text", text: t.value, template: t.quote === "'" }); continue; }
            if (t.type === "ident") {
              r.next();
              const p = r.peek();
              if (!p || p.type !== "lparen") { errors.push("Unknown token '" + t.value + "' at position " + t.pos + " (expected a function call like name(...))"); break; }
              r.next();
              const args: Expr[] = [];
              if (r.peek() && r.peek()!.type === "rparen") { r.next(); errors.push("Function '" + t.value + "()' needs at least the text argument at position " + t.pos); continue; }
              for (;;) {
                args.push(parseAdd(r));
                const sep = r.peek();
                if (sep && sep.type === "comma") { r.next(); continue; }
                if (sep && sep.type === "rparen") { r.next(); break; }
                errors.push("Expected ',' or ')' in call to '" + t.value + "' at position " + (sep ? sep.pos : t.pos));
                break;
              }
              nodes.push({ kind: "call", name: t.value, args, pos: t.pos });
              continue;
            }
            errors.push("Unexpected token '" + t.value + "' at position " + t.pos);
            break;
          }
          return { nodes, errors };
        }
        export interface Segment { text: string; style: Record<string, string | number>; }
        interface FnDef {
          perChar?: boolean;
          minArgs: number;
          run: (args: (number | string)[], env: Record<string, number | string>) => Record<string, string | number>;
        }
        function clamp(n: number): number {
          if (typeof n !== "number" || isNaN(n) || !isFinite(n)) return 0;
          return n;
        }
        const BUILTINS: Record<string, FnDef> = {
          bigtext: { minArgs: 2, run: (a) => ({ fontSize: clamp(a[0] as number) + "px" }) },
          smalltext: { minArgs: 2, run: (a) => ({ fontSize: clamp(a[0] as number) + "px" }) },
          color: {
            perChar: true, minArgs: 4,
            run: (a) => {
              const rr = Math.max(0, Math.min(255, Math.round(clamp(a[0] as number))));
              const gg = Math.max(0, Math.min(255, Math.round(clamp(a[1] as number))));
              const bb = Math.max(0, Math.min(255, Math.round(clamp(a[2] as number))));
              return { color: "rgb(" + rr + ", " + gg + ", " + bb + ")" };
            },
          },
          rainbow: {
            perChar: true, minArgs: 1,
            run: (_a, env) => {
              const total = Math.max(1, Number(env.total_chars) || 1);
              const hue = ((Number(env.char_pos) || 0) * 360) / total;
              return { color: "hsl(" + Math.round(hue) + ", 90%, 45%)" };
            },
          },
          bold: { minArgs: 1, run: () => ({ fontWeight: "bold" }) },
          italic: { minArgs: 1, run: () => ({ fontStyle: "italic" }) },
          underline: { minArgs: 1, run: () => ({ textDecoration: "underline" }) },
          strikethrough: { minArgs: 1, run: () => ({ textDecoration: "line-through" }) },
          font: { minArgs: 2, run: (a) => ({ fontFamily: String(a[0]) }) },
          spacing: { minArgs: 2, run: (a) => ({ letterSpacing: clamp(a[0] as number) + "px" }) },
          width: { minArgs: 2, run: (a) => ({ display: "inline-block", maxWidth: clamp(a[0] as number) + "px" }) },
          align: {
            minArgs: 2,
            run: (a) => {
              const mode = String(a[0]).toLowerCase();
              const ok = mode === "left" || mode === "center" || mode === "right" || mode === "justify";
              return { display: "block", textAlign: ok ? mode : "left" };
            },
          },
          upper: { minArgs: 1, run: () => ({ textTransform: "uppercase" }) },
          lower: { minArgs: 1, run: () => ({ textTransform: "lowercase" }) },
          repeat: { minArgs: 2, run: () => ({}) },
        };
        const DEFAULT_GLOBALS: Record<string, number> = { R: 255, G: 255, B: 255, PI: Math.PI, E: Math.E };
        function evalExpr(e: Expr, env: Record<string, number | string>): number | string {
          switch (e.kind) {
            case "num": return e.value;
            case "str": return e.template ? interpolate(e.value, env) : e.value;
            case "var": {
              const v = env[e.name];
              if (v === undefined) {
                if (e.modifier === "") return e.name; // bare unknown word acts as text, e.g. align(center, ...)
                return 0;
              }
              if (typeof v === "number") return v;
              return String(v);
            }
            case "neg": return -clamp(evalExpr(e.expr, env) as number);
            case "bin": {
              const l = evalExpr(e.left, env);
              const rr = evalExpr(e.right, env);
              const ln = typeof l === "number" ? l : parseFloat(String(l)) || 0;
              const rn = typeof rr === "number" ? rr : parseFloat(String(rr)) || 0;
              switch (e.op) {
                case "+": return clamp(ln + rn);
                case "-": return clamp(ln - rn);
                case "*": return clamp(ln * rn);
                case "/": return clamp(rn === 0 ? 0 : ln / rn);
                case "^": return clamp(Math.pow(ln, rn));
              }
              return 0;
            }
          }
        }
        function interpolate(tpl: string, env: Record<string, number | string>): string {
          let out = "";
          let i = 0;
          while (i < tpl.length) {
            const c = tpl[i];
            if (c === "{") {
              const end = tpl.indexOf("}", i + 1);
              if (end === -1) { out += c; i++; continue; }
              const inner = tpl.slice(i + 1, end);
              try {
                const toks = tokenize(inner);
                const r = new TokenReader(toks);
                const e = parseAdd(r);
                const v = evalExpr(e, env);
                out += String(v);
              } catch { out += tpl.slice(i, end + 1); }
              i = end + 1;
              continue;
            }
            out += c; i++;
          }
          return out;
        }
        export interface RenderResult { segments: Segment[]; errors: string[]; }
        export function renderProgram(src: string): RenderResult {
          const { nodes, errors } = parseProgram(src);
          const segments: Segment[] = [];
          for (const node of nodes) {
            if (node.kind === "text") {
              segments.push({ text: interpolate(node.text, { ...DEFAULT_GLOBALS, char_pos: 0, char: "", char_code: 0, total_chars: 0 }), style: {} });
              continue;
            }
            const def = BUILTINS[node.name.toLowerCase()];
            if (!def) { errors.push("Unknown function '" + node.name + "' at position " + node.pos); continue; }
            if (node.args.length < def.minArgs) { errors.push("Function '" + node.name + "' needs at least " + def.minArgs + " arguments at position " + node.pos); continue; }
            const baseEnv: Record<string, number | string> = { ...DEFAULT_GLOBALS, char_pos: 0, char: "", char_code: 0, total_chars: 0 };
            const textArg = node.args[node.args.length - 1];
            const text = String(evalExpr(textArg, baseEnv));
            const styleArgs = node.args.slice(0, -1);
            if (def.perChar) {
              const chars = Array.from(text);
              for (let i = 0; i < chars.length; i++) {
                const env: Record<string, number | string> = {
                  ...baseEnv,
                  char_pos: i,
                  char: chars[i],
                  char_code: chars[i].charCodeAt(0),
                  total_chars: chars.length,
                };
                const argv: (number | string)[] = styleArgs.map((a) => evalExpr(a, env));
                let style: Record<string, string | number> = {};
                try { style = def.run(argv, env); } catch { /* keep empty style */ }
                let t = chars[i];
                if (node.name.toLowerCase() === "repeat") {
                  const n = Math.max(0, Math.min(1000, Math.round(clamp(argv[0] as number))));
                  t = n > 0 ? chars[i].repeat(n) : "";
                }
                segments.push({ text: t, style });
              }
            } else {
              const argv: (number | string)[] = styleArgs.map((a) => evalExpr(a, baseEnv));
              let style: Record<string, string | number> = {};
              try { style = def.run(argv, baseEnv); } catch { /* keep empty style */ }
              let t = text;
              if (node.name.toLowerCase() === "repeat") {
                const n = Math.max(0, Math.min(1000, Math.round(clamp(argv[0] as number))));
                t = n > 0 ? text.repeat(n) : "";
              }
              segments.push({ text: t, style });
            }
          }
          return { segments, errors };
        }
