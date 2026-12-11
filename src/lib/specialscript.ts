// SpecialScript v2: a small client-side text-processing markup language.
// See docs/specialscript-grammar.md for the full grammar and reserved syntax.

        export interface Token { type: string; value: string; pos: number; quote?: string; }
        class SSErr extends Error {}
        export function tokenize(src: string): Token[] {
          const tokens: Token[] = []; let i = 0;
          while (i < src.length) {
            const c = src[i];
            if (c === "#") { while (i < src.length && src[i] !== "\n") i++; continue; }
            if (/\s/.test(c)) { i++; continue; }
            if ("{}(),".indexOf(c) !== -1) { const m: Record<string,string> = {"{":"lbrace","}":"rbrace","(":"lparen",")":"rparen",",":"comma"}; tokens.push({ type: m[c], value: c, pos: i }); i++; continue; }
            if (c === "=") { tokens.push({ type: "assign", value: c, pos: i }); i++; continue; }
            if (c === "@" || c === "$") { tokens.push({ type: c === "@" ? "at" : "dollar", value: c, pos: i }); i++; continue; }
            if ("+-*/^".indexOf(c) !== -1) { tokens.push({ type: "op", value: c, pos: i }); i++; continue; }
            if (c === '"' || c === "'") {
              const quote = c; const start = i; i++; let s = "";
              while (i < src.length && src[i] !== quote) { if (src[i] === "\\" && i + 1 < src.length) { s += src[i + 1]; i += 2; } else { s += src[i]; i++; } }
              if (i >= src.length) throw new SSErr("Unterminated string starting at position " + start);
              i++; tokens.push({ type: "string", value: s, pos: start, quote }); continue;
            }
            if (/[0-9]/.test(c)) { const start = i; while (i < src.length && /[0-9.]/.test(src[i])) i++; tokens.push({ type: "num", value: src.slice(start, i), pos: start }); continue; }
            if (/[A-Za-z_]/.test(c)) { const start = i; while (i < src.length && /[A-Za-z0-9_]/.test(src[i])) i++; tokens.push({ type: "ident", value: src.slice(start, i), pos: start }); continue; }
            throw new SSErr("Unexpected character '" + c + "' at position " + i);
          }
          return tokens;
        }
        export type Expr =
          | { kind: "num"; value: number }
          | { kind: "str"; value: string; template: boolean }
          | { kind: "content"; chunks: Chunk[]; pos: number }
          | { kind: "var"; name: string; modifier: string }
          | { kind: "bin"; op: string; left: Expr; right: Expr }
          | { kind: "neg"; expr: Expr };
        export type Chunk =
          | { kind: "str"; text: string; template: boolean }
          | { kind: "call"; name: string; args: Expr[]; pos: number }
          | { kind: "var"; name: string; modifier: string; pos: number };
        export type SSNode =
          | { kind: "content"; chunks: Chunk[] }
          | { kind: "text"; text: string; template: boolean }
          | { kind: "call"; name: string; args: Expr[]; pos: number }
          | { kind: "assign"; name: string; expr: Expr; pos: number };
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
            if (t && t.type === "op" && (t.value === "+" || t.value === "-")) { r.next(); left = { kind: "bin", op: t.value, left, right: parseMul(r) }; } else return left;
          }
        }
        function parseMul(r: TokenReader): Expr {
          let left = parsePow(r);
          for (;;) {
            const t = r.peek();
            if (t && t.type === "op" && (t.value === "*" || t.value === "/")) { r.next(); left = { kind: "bin", op: t.value, left, right: parsePow(r) }; } else return left;
          }
        }
        function parsePow(r: TokenReader): Expr {
          const base = parseUnary(r);
          const t = r.peek();
          if (t && t.type === "op" && t.value === "^") { r.next(); return { kind: "bin", op: "^", left: base, right: parsePow(r) }; }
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
          if (t.type === "lbrace") return { kind: "content", chunks: parseBraceBody(r, t.pos), pos: t.pos };
          if (t.type === "at" || t.type === "dollar") {
            const id = r.next();
            if (!id || id.type !== "ident") { r.errors.push("Expected a variable name after " + t.value + " at position " + t.pos); return { kind: "num", value: 0 }; }
            return { kind: "var", name: id.value, modifier: t.type };
          }
          if (t.type === "ident") {
            const nxt = r.peek();
            if (nxt && nxt.type === "lparen") r.errors.push("Function calls cannot be used inside arithmetic expressions (wrap them in braces instead) at position " + t.pos);
            return { kind: "var", name: t.value, modifier: "" };
          }
          if (t.type === "lparen") {
            const e = parseAdd(r);
            const close = r.peek();
            if (close && close.type === "rparen") r.next(); else r.errors.push("Missing closing ')' at position " + t.pos);
            return e;
          }
          r.errors.push("Unexpected token '" + t.value + "' at position " + t.pos);
          return { kind: "num", value: 0 };
        }
        function parseBraceBody(r: TokenReader, openPos: number): Chunk[] {
          const chunks: Chunk[] = [];
          for (;;) {
            const t = r.peek();
            if (!t) { r.errors.push("Missing } to close brace block at position " + openPos); break; }
            if (t.type === "rbrace") { r.next(); break; }
            if (t.type === "string") { r.next(); chunks.push({ kind: "str", text: t.value, template: t.quote === "'" }); continue; }
            if (t.type === "at" || t.type === "dollar") {
              r.next();
              const id = r.next();
              if (!id || id.type !== "ident") { r.errors.push("Expected a variable name after " + t.value + " at position " + t.pos); break; }
              chunks.push({ kind: "var", name: id.value, modifier: t.type, pos: t.pos });
              continue;
            }
            if (t.type === "ident") {
              r.next();
              const p = r.peek();
              if (p && p.type === "lparen") {
                r.next();
                const args: Expr[] = [];
                if (r.peek() && r.peek()!.type === "rparen") { r.next(); r.errors.push("Function '" + t.value + "()' needs at least the text argument at position " + t.pos); continue; }
                for (;;) {
                  args.push(parseAdd(r));
                  const sep = r.peek();
                  if (sep && sep.type === "comma") { r.next(); continue; }
                  if (sep && sep.type === "rparen") { r.next(); break; }
                  r.errors.push("Expected ',' or ')' in call to '" + t.value + "' at position " + (sep ? sep.pos : t.pos));
                  break;
                }
                chunks.push({ kind: "call", name: t.value, args, pos: t.pos });
              } else chunks.push({ kind: "var", name: t.value, modifier: "", pos: t.pos });
              continue;
            }
            r.errors.push("Unexpected token '" + t.value + "' inside brace block at position " + t.pos);
            break;
          }
          return chunks;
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
            if (t.type === "lbrace") { r.next(); nodes.push({ kind: "content", chunks: parseBraceBody(r, t.pos) }); continue; }
            if (t.type === "string") { r.next(); nodes.push({ kind: "text", text: t.value, template: t.quote === "'" }); continue; }
            if (t.type === "at" || t.type === "dollar") {
              r.next();
              const id = r.next();
              if (!id || id.type !== "ident") { errors.push("Expected a variable name after " + t.value + " at position " + t.pos); break; }
              const eq = r.peek();
              if (!eq || eq.type !== "assign") { errors.push("Expected '=' after variable name '" + id.value + "' at position " + (eq ? eq.pos : t.pos)); break; }
              r.next();
              nodes.push({ kind: "assign", name: id.value, expr: parseAdd(r), pos: t.pos });
              continue;
            }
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
        interface FnDef { perChar?: boolean; minArgs: number; run: (args: (number | string)[], env: Record<string, number | string>) => Record<string, string | number>; }
        function clamp(n: number): number { if (typeof n !== "number" || isNaN(n) || !isFinite(n)) return 0; return n; }
        const BUILTINS: Record<string, FnDef> = {
          bigtext: { minArgs: 2, run: (a) => ({ fontSize: clamp(a[0] as number) + "px" }) },
          smalltext: { minArgs: 2, run: (a) => ({ fontSize: clamp(a[0] as number) + "px" }) },
          color: { perChar: true, minArgs: 4, run: (a) => ({ color: "rgb(" + Math.max(0, Math.min(255, Math.round(clamp(a[0] as number)))) + ", " + Math.max(0, Math.min(255, Math.round(clamp(a[1] as number)))) + ", " + Math.max(0, Math.min(255, Math.round(clamp(a[2] as number)))) + ")" }) },
          rainbow: { perChar: true, minArgs: 1, run: (_a, env) => ({ color: "hsl(" + Math.round(((Number(env.char_pos) || 0) * 360) / Math.max(1, Number(env.total_chars) || 1)) + ", 90%, 45%)" }) },
          bold: { minArgs: 1, run: () => ({ fontWeight: "bold" }) },
          italic: { minArgs: 1, run: () => ({ fontStyle: "italic" }) },
          underline: { minArgs: 1, run: () => ({ textDecoration: "underline" }) },
          strikethrough: { minArgs: 1, run: () => ({ textDecoration: "line-through" }) },
          font: { minArgs: 2, run: (a) => ({ fontFamily: String(a[0]) }) },
          spacing: { minArgs: 2, run: (a) => ({ letterSpacing: clamp(a[0] as number) + "px" }) },
          width: { minArgs: 2, run: (a) => ({ display: "inline-block", maxWidth: clamp(a[0] as number) + "px" }) },
          align: { minArgs: 2, run: (a) => { const mode = String(a[0]).toLowerCase(); const ok = mode === "left" || mode === "center" || mode === "right" || mode === "justify"; return { display: "block", textAlign: ok ? mode : "left" }; } },
          upper: { minArgs: 1, run: () => ({ textTransform: "uppercase" }) },
          lower: { minArgs: 1, run: () => ({ textTransform: "lowercase" }) },
          repeat: { minArgs: 2, run: () => ({}) },
        };
        const DEFAULT_GLOBALS: Record<string, number | string> = { R: 255, G: 255, B: 255, PI: Math.PI, E: Math.E };
        interface Ctx { globals: Record<string, number | string>; errors: string[]; }
        function baseEnv(ctx: Ctx): Record<string, number | string> { return { ...ctx.globals, char_pos: 0, char: "", char_code: 0, total_chars: 0 }; }
        function lookupVar(name: string, modifier: string, env: Record<string, number | string>): number | string {
          const v = env[name];
          if (v === undefined) { if (modifier === "") return name; return 0; }
          return typeof v === "number" ? v : String(v);
        }
        function evalExpr(e: Expr, env: Record<string, number | string>): number | string {
          switch (e.kind) {
            case "num": return e.value;
            case "str": return e.template ? interpolate(e.value, env) : e.value;
            case "content": return chunksText(e.chunks, env);
            case "var": return lookupVar(e.name, e.modifier, env);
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
        function chunksText(chunks: Chunk[], env: Record<string, number | string>): string {
          let out = "";
          for (const ch of chunks) {
            if (ch.kind === "str") out += ch.template ? interpolate(ch.text, env) : ch.text;
            else if (ch.kind === "var") out += String(lookupVar(ch.name, ch.modifier, env));
            else if (ch.kind === "call") out += evalCallText(ch, env);
          }
          return out;
        }
        function evalCallText(node: { kind: "call"; name: string; args: Expr[]; pos: number }, env: Record<string, number | string>): string {
          const last = node.args[node.args.length - 1];
          if (!last) return "";
          if (last.kind === "content") return chunksText(last.chunks, env);
          return String(evalExpr(last, env));
        }
        function interpolate(tpl: string, env: Record<string, number | string>): string {
          let out = ""; let i = 0;
          while (i < tpl.length) {
            const c = tpl[i];
            if (c === "{") {
              const end = tpl.indexOf("}", i + 1);
              if (end === -1) { out += c; i++; continue; }
              const inner = tpl.slice(i + 1, end);
              try {
                const r = new TokenReader(tokenize(inner));
                out += String(evalExpr(parseAdd(r), env));
              } catch { out += tpl.slice(i, end + 1); }
              i = end + 1; continue;
            }
            out += c; i++;
          }
          return out;
        }
        const MAX_SEGMENTS = 20000;
        function evalContent(chunks: Chunk[], ctx: Ctx): Segment[] {
          const env = baseEnv(ctx);
          const segments: Segment[] = [];
          for (const ch of chunks) {
            if (segments.length > MAX_SEGMENTS) { ctx.errors.push("Too much output; stopped rendering"); break; }
            if (ch.kind === "str") segments.push({ text: ch.template ? interpolate(ch.text, env) : ch.text, style: {} });
            else if (ch.kind === "var") segments.push({ text: String(lookupVar(ch.name, ch.modifier, env)), style: {} });
            else if (ch.kind === "call") segments.push(...evalCall(ch, ctx));
          }
          return segments;
        }
        function evalCall(node: { kind: "call"; name: string; args: Expr[]; pos: number }, ctx: Ctx): Segment[] {
          const def = BUILTINS[node.name.toLowerCase()];
          if (!def) { ctx.errors.push("Unknown function '" + node.name + "' at position " + node.pos); return []; }
          if (node.args.length < def.minArgs) { ctx.errors.push("Function '" + node.name + "' needs at least " + def.minArgs + " arguments at position " + node.pos); return []; }
          const env = baseEnv(ctx);
          const last = node.args[node.args.length - 1];
          let segments: Segment[];
          if (last.kind === "content") segments = evalContent(last.chunks, ctx);
          else if (last.kind === "str") segments = [{ text: last.template ? interpolate(last.value, env) : last.value, style: {} }];
          else segments = [{ text: String(evalExpr(last, env)), style: {} }];
          const styleArgs = node.args.slice(0, -1);
          const name = node.name.toLowerCase();
          if (name === "repeat") {
            const n = Math.max(0, Math.min(1000, Math.round(clamp(evalExpr(styleArgs[0], env) as number))));
            let repeated: Segment[] = [];
            for (let k = 0; k < n; k++) repeated = repeated.concat(segments);
            if (repeated.length > MAX_SEGMENTS) { ctx.errors.push("repeat() produced too much output"); repeated = repeated.slice(0, MAX_SEGMENTS); }
            return repeated;
          }
          if (def.perChar) {
            const out: Segment[] = [];
            let globalIdx = 0;
            const total = segments.reduce((acc, s) => acc + Array.from(s.text).length, 0);
            for (const seg of segments) {
              const chars = Array.from(seg.text);
              for (let i = 0; i < chars.length; i++) {
                const charEnv: Record<string, number | string> = { ...ctx.globals, char_pos: globalIdx, char: chars[i], char_code: chars[i].charCodeAt(0), total_chars: total };
                const argv: (number | string)[] = styleArgs.map((a) => evalExpr(a, charEnv));
                let outer: Record<string, string | number> = {};
                try { outer = def.run(argv, charEnv); } catch { }
                out.push({ text: chars[i], style: { ...seg.style, ...outer } });
                globalIdx++;
                if (out.length > MAX_SEGMENTS) { ctx.errors.push("Too much output; stopped rendering"); return out; }
              }
            }
            return out;
          }
          const argv: (number | string)[] = styleArgs.map((a) => evalExpr(a, env));
          let outer: Record<string, string | number> = {};
          try { outer = def.run(argv, env); } catch { }
          return segments.map((s) => ({ text: s.text, style: { ...s.style, ...outer } }));
        }
        export interface RenderResult { segments: Segment[]; errors: string[]; }
        export function renderProgram(src: string): RenderResult {
          const { nodes, errors } = parseProgram(src);
          const ctx: Ctx = { globals: { ...DEFAULT_GLOBALS }, errors: [...errors] };
          const segments: Segment[] = [];
          for (const node of nodes) {
            if (segments.length > MAX_SEGMENTS) { ctx.errors.push("Too much output; stopped rendering"); break; }
            if (node.kind === "assign") { ctx.globals[node.name] = evalExpr(node.expr, baseEnv(ctx)); continue; }
            if (node.kind === "text") { segments.push({ text: interpolate(node.text, baseEnv(ctx)), style: {} }); continue; }
            if (node.kind === "content") { segments.push(...evalContent(node.chunks, ctx)); continue; }
            segments.push(...evalCall(node, ctx));
          }
          return { segments, errors: ctx.errors };
        }
