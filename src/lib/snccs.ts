// SNCCS v0.2 runtime (Small/Medium-tier client-side implementation).
// Spec: docs/snccs-spec.md. Renders SNCCS source into styled text segments.

export interface Segment {
  text: string;
  style: Record<string, string | number>;
}

export interface SnccsResult {
  segments: Segment[];
  errors: string[];
  warnings: string[];
}

type Value = number | string | boolean | null | Value[] | { __color: string };

interface Var { value: Value; mutable: boolean }

interface Ctx {
  vars: Map<string, Var>;
  segments: Segment[];
  errors: string[];
  warnings: string[];
  src: string;
  file: string;
  // per-character binding while a per-char function or iterator runs
  charVars: Map<string, number | string>;
}

interface SourceRange {
  startLine: number;
  startCol: number;
  endLine: number;
  endCol: number;
}

function callRange(open: Tok | undefined, close: Tok | undefined): SourceRange | undefined {
  if (!open || !close) return undefined;
  return { startLine: open.line, startCol: open.col, endLine: close.line, endCol: close.col + close.value.length };
}

const err = (ctx: Ctx, line: number, col: number, msg: string, range?: SourceRange) => {
  const lines = ctx.src.split("\n");
  const startLine = Math.max(1, range?.startLine ?? line);
  const endLine = Math.max(startLine, range?.endLine ?? startLine);
  const startCol = Math.max(1, range?.startCol ?? Math.max(1, col));
  const endCol = Math.max(1, range?.endCol ?? startCol + 1);
  const source = [];
  for (let currentLine = startLine; currentLine <= endLine; currentLine++) {
    const text = lines[currentLine - 1] ?? "";
    const chars = Array.from(text);
    const from = currentLine === startLine ? Math.min(startCol - 1, chars.length) : 0;
    const to = currentLine === endLine ? Math.min(Math.max(from, endCol - 1), chars.length) : chars.length;
    const spanLength = Math.max(1, to - from);
    source.push(
      `|${currentLine}  ${text}`,
      `|${currentLine + 1}  ${"-".repeat(from)}${"~".repeat(spanLength)}${"-".repeat(Math.max(0, chars.length - to))}`
    );
  }
  ctx.errors.push(`|1  # Line number\n${source.join("\n")}\n${msg}.`);
};
const warn = (ctx: Ctx, msg: string) => ctx.warnings.push("WARNING: " + msg);

const isColor = (v: Value): v is { __color: string } =>
  typeof v === "object" && v !== null && "__color" in v;

const cssColor = (v: Value): string | null => {
  if (isColor(v)) return v.__color;
  if (typeof v === "string" && /^#[0-9a-fA-F]{3,8}$/.test(v)) return v;
  return null;
};

const hexToRgb = (hex: string): [number, number, number, number] => {
  let h = hex.slice(1);
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (h.length === 6) h += "ff";
  const n = parseInt(h, 16);
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, (n & 255) / 255];
};

const rgbToHex = (r: number, g: number, b: number, a = 1): Value => {
  const c = (x: number) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, "0");
  const hex = "#" + c(r) + c(g) + c(b) + (a < 1 ? c(a * 255) : "");
  return { __color: hex };
};

// ---------- tokenization ----------

interface Tok { type: string; value: string; line: number; col: number }

function tokenize(src: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0, line = 1, col = 1;
  const push = (type: string, value: string, l = line, c = col) => toks.push({ type, value, line: l, col: c });
  const adv = (s: string) => { for (const ch of s) { if (ch === "\n") { line++; col = 1; } else col++; i += ch.length; } };
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\n") { push("NEWLINE", "\n"); adv(ch); continue; }
    if (/\s/.test(ch)) { adv(ch); continue; }
    if (ch === "#") { // hex color literal per the SNCCS spec (e.g. #FF0000)
      const cm = /^#[0-9a-fA-F]{3,8}/.exec(src.slice(i));
      if (cm) { const l = line, c = col; push("COLOR", cm[0], l, c); adv(cm[0]); continue; }
      adv(ch); continue;
    }
    if ((ch === "'" || ch === "\u2019") && src[i + 1] === ch) { // formatted string: ''...'' (straight) or curly ’’...’’
      const q = ch + ch;
      const end = src.indexOf(q, i + 2);
      const l = line, c = col;
      if (end < 0) { push("FSTRING", src.slice(i + 2)); adv(src.slice(i)); continue; }
      push("FSTRING", src.slice(i + 2, end), l, c); adv(src.slice(i, end + 2)); continue;
    }
    if (ch === '"' || ch === "\u201c" || ch === "\u201d") {
      const close = ch === '"' ? '"' : ch === "\u201c" ? "\u201d" : '"';
      const end = src.indexOf(close, i + 1);
      const l = line, c = col;
      if (end < 0) { push("STRING", src.slice(i + 1)); adv(src.slice(i)); continue; }
      push("STRING", src.slice(i + 1, end), l, c); adv(src.slice(i, end + 1)); continue;
    }
    if (ch === "{") {
      // scan balanced braces, respecting strings
      let depth = 0, j = i;
      while (j < src.length) {
        const cj = src[j];
        if (cj === '"' || cj === "\u201c") { const e = src.indexOf(cj === '"' ? '"' : "\u201d", j + 1); j = e < 0 ? src.length : e + 1; continue; }
        if ((cj === "'" || cj === "\u2019") && src[j + 1] === cj) { const e = src.indexOf(cj + cj, j + 2); j = e < 0 ? src.length : e + 2; continue; }
        if (cj === "{") depth++;
        else if (cj === "}") { depth--; if (depth === 0) break; }
        j++;
      }
      const l = line, c = col;
      push("CONTENT", src.slice(i + 1, j), l, c);
      adv(src.slice(i, Math.min(j + 1, src.length)));
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(src[i + 1] ?? ""))) {
      const m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(src.slice(i))!;
      push("NUMBER", m[0]); adv(m[0]); continue;
    }
    if (/[A-Za-z_@$]/.test(ch)) {
      const m = /^[@$]?[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i))!;
      push(m[0].startsWith("@") || m[0].startsWith("$") ? "VARREF" : "IDENT", m[0]); adv(m[0]); continue;
    }
    if ("()[],=+-*/^%<>!".includes(ch)) {
      if ((ch === "=" || ch === "!" || ch === "<" || ch === ">") && src[i + 1] === "=") { push("OP", ch + "="); adv(src.slice(i, i + 2)); continue; }
      if (ch === "&" || ch === "|") { adv(ch); continue; }
      push("OP", ch); adv(ch); continue;
    }
    adv(ch); // skip anything else
  }
  return toks;
}

// ---------- expression evaluation ----------

const num = (v: Value): number => (typeof v === "number" ? v : typeof v === "boolean" ? (v ? 1 : 0) : typeof v === "string" ? parseFloat(v) || 0 : 0);
const str = (v: Value): string => (v === null ? "" : isColor(v) ? v.__color : typeof v === "object" ? JSON.stringify(v) : String(v));
const bool = (v: Value): boolean => !(v === false || v === null || v === 0 || v === "");

function lookup(ctx: Ctx, name: string, line: number, col: number): Value {
  const bare = name.replace(/^[@$]/, "");
  if (ctx.charVars.has(bare)) return ctx.charVars.get(bare) as Value;
  const v = ctx.vars.get(bare);
  if (v) return v.value;
  // built-in globals
  if (bare === "PI") return Math.PI;
  if (bare === "E") return Math.E;
  if (bare === "true") return true;
  if (bare === "false") return false;
  if (bare === "null") return null;
  if (bare === "version") return "0.2";
  return bare; // bare word falls back to its own name as text
}

function callMath(ctx: Ctx, name: string, args: Value[], line: number, col: number, range?: SourceRange): Value {
  const n = args.map(num);
  switch (name) {
    case "add": return n[0] + n[1];
    case "subtract": return n[0] - n[1];
    case "multiply": return n[0] * n[1];
    case "divide": if (n[1] === 0) { err(ctx, line, col, "Division by zero", range); return 0; } return n[0] / n[1];
    case "modulo": if (n[1] === 0) { err(ctx, line, col, "Division by zero in modulo", range); return 0; } return n[0] % n[1];
    case "power": return Math.pow(n[0], n[1]);
    case "sqrt": return Math.sqrt(n[0]);
    case "abs": return Math.abs(n[0]);
    case "min": return Math.min(...n);
    case "max": return Math.max(...n);
    case "round": return Math.round(n[0]);
    case "floor": return Math.floor(n[0]);
    case "ceil": return Math.ceil(n[0]);
    case "clamp": return Math.min(Math.max(n[0], n[1]), n[2]);
    case "lerp": return n[0] + (n[1] - n[0]) * n[2];
    case "sin": return Math.sin(n[0]);
    case "cos": return Math.cos(n[0]);
    case "tan": return Math.tan(n[0]);
    case "log": return n.length > 1 ? Math.log(n[0]) / Math.log(n[1]) : Math.log(n[0]);
    case "random": return n[0] + Math.random() * (n[1] - n[0]);
    case "randomChoice": return args[Math.floor(Math.random() * args.length)] ?? null;
    case "noise": {
      const x = Math.sin(n[0] * 12.9898) * 43758.5453;
      return x - Math.floor(x);
    }
    case "if": return bool(n[0]) ? args[1] : args[2];
    case "equals": return str(args[0]) === str(args[1]);
    case "notEquals": return str(args[0]) !== str(args[1]);
    case "greaterThan": return n[0] > n[1];
    case "lessThan": return n[0] < n[1];
    case "greaterEqual": return n[0] >= n[1];
    case "lessEqual": return n[0] <= n[1];
    case "and": return bool(n[0]) && bool(n[1]);
    case "or": return bool(n[0]) || bool(n[1]);
    case "not": return !bool(n[0]);
    case "isEven": return Math.round(n[0]) % 2 === 0;
    case "isOdd": return Math.round(n[0]) % 2 !== 0;
    case "isEmpty": return args[0] === null || args[0] === "" || (Array.isArray(args[0]) && args[0].length === 0);
    case "isNull": return args[0] === null;
    case "isNumber": return typeof args[0] === "number";
    case "isString": return typeof args[0] === "string";
    // color math
    case "rgb": return rgbToHex(n[0], n[1], n[2]);
    case "rgba": return rgbToHex(n[0], n[1], n[2], n[3]);
    case "hsl": case "hsla": {
      const h = ((n[0] % 360) + 360) % 360 / 360, s = Math.min(1, Math.max(0, n[1] > 1 ? n[1] / 100 : n[1])), l = Math.min(1, Math.max(0, n[2] > 1 ? n[2] / 100 : n[2]));
      const f = (p: number, q: number, t: number) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
      let r = l, g = l, b = l;
      if (s !== 0) { const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; r = f(p, q, h + 1 / 3); g = f(p, q, h); b = f(p, q, h - 1 / 3); }
      return rgbToHex(r * 255, g * 255, b * 255, name === "hsla" ? n[3] : 1);
    }
    case "hex": return cssColor(str(args[0])) ? { __color: str(args[0]) } : null;
    case "mixColor": {
      const a = hexToRgb(cssColor(args[0]) ?? "#000000"), b = hexToRgb(cssColor(args[1]) ?? "#ffffff"), t = n[2];
      return rgbToHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t);
    }
    case "lighten": case "darken": case "saturate": case "desaturate": {
      const rgb = hexToRgb(cssColor(args[0]) ?? "#000000");
      const amt = (name === "darken" || name === "desaturate" ? -1 : 1) * n[1] * 255;
      if (name === "lighten" || name === "darken") return rgbToHex(rgb[0] + amt, rgb[1] + amt, rgb[2] + amt, rgb[3]);
      const avg = (rgb[0] + rgb[1] + rgb[2]) / 3;
      return rgbToHex(avg + (rgb[0] - avg) * (1 + n[1] * (name === "saturate" ? 1 : -1)), avg + (rgb[1] - avg) * (1 + n[1] * (name === "saturate" ? 1 : -1)), avg + (rgb[2] - avg) * (1 + n[1] * (name === "saturate" ? 1 : -1)), rgb[3]);
    }
    case "hueRotate": {
      const [r, g, b, a] = hexToRgb(cssColor(args[0]) ?? "#000000");
      const rad = (n[1] * Math.PI) / 180, c = Math.cos(rad), s = Math.sin(rad);
      return rgbToHex(
        r * (0.213 + c * 0.787 - s * 0.213) + g * (0.715 - c * 0.715 - s * 0.715) + b * (0.072 - c * 0.072 + s * 0.928),
        r * (0.213 - c * 0.213 + s * 0.143) + g * (0.715 + c * 0.285 + s * 0.140) + b * (0.072 - c * 0.072 - s * 0.283),
        r * (0.213 - c * 0.213 - s * 0.787) + g * (0.715 - c * 0.715 + s * 0.715) + b * (0.072 + c * 0.928 + s * 0.072),
        a
      );
    }
    case "complement": return callMath(ctx, "hueRotate", [args[0], 180], line, col, range);
    case "colorAlpha": {
      const [r, g, b] = hexToRgb(cssColor(args[0]) ?? "#000000");
      return rgbToHex(r, g, b, n[1]);
    }
    // string processing
    case "length": return typeof args[0] === "string" ? Array.from(args[0] as string).length : Array.isArray(args[0]) ? args[0].length : str(args[0]).length;
    case "charCount": return Array.from(str(args[0])).length;
    case "wordCount": return str(args[0]).trim() ? str(args[0]).trim().split(/\s+/).length : 0;
    case "lineCount": return str(args[0]) ? str(args[0]).split("\n").length : 0;
    case "indexOf": return str(args[0]).indexOf(str(args[1]));
    case "lastIndexOf": return str(args[0]).lastIndexOf(str(args[1]));
    case "contains": return str(args[0]).includes(str(args[1]));
    case "startsWith": return str(args[0]).startsWith(str(args[1]));
    case "endsWith": return str(args[0]).endsWith(str(args[1]));
    case "toString": return str(args[0]);
    case "toNumber": return num(args[0]);
    case "trim": return str(args[0]).trim();
    case "padStart": return str(args[0]).padStart(Math.round(n[1]), str(args[2]) || " ");
    case "padEnd": return str(args[0]).padEnd(Math.round(n[1]), str(args[2]) || " ");
    case "uppercase": return str(args[0]).toUpperCase();
    case "lowercase": return str(args[0]).toLowerCase();
    case "capitalize": { const s = str(args[0]); return s.charAt(0).toUpperCase() + s.slice(1); }
    case "reverse": return Array.from(str(args[0])).reverse().join("");
    case "replace": return str(args[0]).split(str(args[1])).join(str(args[2]));
    case "typeOf": return typeof args[0] === "number" ? "f64" : typeof args[0] === "boolean" ? "bool" : isColor(args[0]) ? "color" : Array.isArray(args[0]) ? "array" : args[0] === null ? "null" : "string";
    case "isDefined": return ctx.vars.has(str(args[0]));
    case "isMutable": return ctx.vars.get(str(args[0]))?.mutable ?? false;
    case "constant": return args[0];
    case "copy": return Array.isArray(args[0]) ? [...args[0]] : args[0];
    case "format": {
      let idx = 0;
      return str(args[0]).replace(/%[sdfo%]|\{\}/g, (m) => {
        if (m === "%%") return "%";
        const v = args[1] && Array.isArray(args[1]) ? (args[1] as Value[])[idx++] : args[1];
        if (m === "%d") return String(Math.round(num(v)));
        if (m === "%f") return num(v).toFixed(2);
        return str(v);
      });
    }
    case "validate": return typeof args[0] === typeof args[1] || (num(args[0]) !== 0 && !Number.isNaN(num(args[0])));
    case "group": case "span": case "block": case "paragraph": case "scope": case "listItem": return null;
    case "version": return "0.2";
    case "platform": return "web-css";
    default: return undefined as unknown as Value;
  }
}

const PURE = new Set(Object.keys({
  add:1,subtract:1,multiply:1,divide:1,modulo:1,power:1,sqrt:1,abs:1,min:1,max:1,round:1,floor:1,ceil:1,clamp:1,lerp:1,
  sin:1,cos:1,tan:1,log:1,random:1,randomChoice:1,noise:1,if:1,equals:1,notEquals:1,greaterThan:1,lessThan:1,greaterEqual:1,lessEqual:1,
  and:1,or:1,not:1,isEven:1,isOdd:1,isEmpty:1,isNull:1,isNumber:1,isString:1,rgb:1,rgba:1,hsl:1,hsla:1,hex:1,mixColor:1,lighten:1,
  darken:1,saturate:1,desaturate:1,hueRotate:1,complement:1,colorAlpha:1,length:1,charCount:1,wordCount:1,lineCount:1,indexOf:1,
  lastIndexOf:1,contains:1,startsWith:1,endsWith:1,toString:1,toNumber:1,trim:1,padStart:1,padEnd:1,uppercase:1,lowercase:1,
  capitalize:1,reverse:1,replace:1,typeOf:1,isDefined:1,isMutable:1,constant:1,copy:1,format:1,validate:1,version:1,platform:1,
}));

// expression parser over a token slice
class ExprParser {
  pos = 0;
  constructor(public toks: Tok[], public ctx: Ctx) {}
  peek() { return this.toks[this.pos]; }
  parseExpr(line: number): Value {
    let left = this.parseTerm(line);
    while (this.peek() && this.peek().type === "OP" && ["+", "-"].includes(this.peek().value)) {
      const op = this.toks[this.pos++].value;
      const right = this.parseTerm(line);
      left = op === "+" ? (typeof left === "string" || typeof right === "string" ? str(left) + str(right) : num(left) + num(right)) : num(left) - num(right);
    }
    return left;
  }
  parseTerm(line: number): Value {
    let left = this.parsePower(line);
    while (this.peek() && this.peek().type === "OP" && ["*", "/", "%"].includes(this.peek().value)) {
      const op = this.toks[this.pos++].value;
      if (op === "%") {
        const nx = this.peek();
        // a trailing % with no right operand is a percent literal (e.g. hsl(120, 60%, 40%))
        if (!nx || (nx.type === "OP" && [")", ",", "]"].includes(nx.value))) { left = num(left) / 100; continue; }
      }
      const right = this.parsePower(line);
      if (op === "*") left = num(left) * num(right);
      else if (op === "/") left = callMath(this.ctx, "divide", [left, right], line, 0);
      else left = callMath(this.ctx, "modulo", [left, right], line, 0);
    }
    return left;
  }
  parsePower(line: number): Value {
    let base = this.parsePrimary(line);
    while (this.peek() && this.peek().type === "OP" && this.peek().value === "^") {
      this.pos++;
      base = Math.pow(num(base), num(this.parsePower(line)));
    }
    return base;
  }
  parsePrimary(line: number): Value {
    const t = this.peek();
    if (!t) return null;
    if (t.type === "OP" && t.value === "-") { this.pos++; return -num(this.parsePrimary(line)); }
    if (t.type === "OP" && t.value === "(") {
      this.pos++;
      const v = this.parseExpr(line);
      if (this.peek()?.value === ")") this.pos++;
      return v;
    }
    if (t.type === "NUMBER") { this.pos++; return parseFloat(t.value); }
    if (t.type === "COLOR") { this.pos++; return { __color: t.value }; }
    if (t.type === "CONTENT") { this.pos++; return contentText(t.value); }
    if (t.type === "OP" && t.value === "[") {
      this.pos++;
      const arr: Value[] = [];
      while (this.peek() && !(this.peek().type === "OP" && this.peek().value === "]")) {
        arr.push(this.parseExpr(line));
        if (this.peek()?.value === ",") this.pos++;
      }
      if (this.peek()?.value === "]") this.pos++;
      return arr;
    }
    if (t.type === "STRING") { this.pos++; return t.value; }
    if (t.type === "FSTRING") { this.pos++; return formatString(this.ctx, t.value, line); }
    if (t.type === "IDENT") {
      this.pos++;
      if (this.peek()?.type === "OP" && this.peek().value === "(") {
        const open = this.peek();
        this.pos++;
        const args: Value[] = [];
        while (this.peek() && this.peek().value !== ")") {
          if (this.peek().type === "CONTENT") { args.push(contentText(this.toks[this.pos++].value)); continue; }
          args.push(this.parseExpr(line));
          if (this.peek()?.value === ",") this.pos++;
        }
        const close = this.peek();
        if (this.peek()?.value === ")") this.pos++;
        return callMath(this.ctx, t.value, args, line, t.col, callRange(open, close));
      }
      return lookup(this.ctx, t.value, line, t.col);
    }
    if (t.type === "VARREF") { this.pos++; return lookup(this.ctx, t.value, line, t.col); }
    this.pos++;
    return null;
  }
}

function formatString(ctx: Ctx, raw: string, line: number): string {
  // <name> substitution
  let out = raw.replace(/<([A-Za-z_][A-Za-z0-9_]*)>/g, (_, n) => {
    const v = ctx.vars.get(n);
    return v ? str(v.value) : lookup(ctx, n, line, 0) as string;
  });
  return out;
}

// ---------- content rendering ----------

function contentText(raw: string): string {
  let t = raw.trim();
  if (t.startsWith("{") && t.endsWith("}")) t = t.slice(1, -1).trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("\u201c") && t.endsWith("\u201d"))) t = t.slice(1, -1);
  return t;
}

// reconstruct exact source text for a token run (preserves punctuation and spacing)
function rawSlice(ctx: Ctx, toks: Tok[]): string {
  const lines = ctx.src.split("\n");
  const first = toks[0], last = toks[toks.length - 1];
  // include the delimiters (braces/quotes) the tokenizer consumed but kept out of token values
  // col - 1 already points at the opening delimiter ({, ", or the first curly quote),
  // so only the closing side needs padding: "x" -> 2, {x} -> 2, ''x'' -> 4
  const padEnd = last.type === "CONTENT" ? 2 : last.type === "FSTRING" ? 4 : last.type === "STRING" ? 2 : 0;
  if (first.line === last.line) {
    return (lines[first.line - 1] ?? "").slice(first.col - 1, last.col - 1 + last.value.length + padEnd);
  }
  let out = (lines[first.line - 1] ?? "").slice(first.col - 1);
  for (let l = first.line + 1; l < last.line; l++) out += "\n" + (lines[l - 1] ?? "");
  out += "\n" + (lines[last.line - 1] ?? "").slice(0, last.col - 1 + last.value.length + padEnd);
  return out;
}

// whole remaining line(s) for bare text statements (keeps trailing punctuation)
function bareSlice(ctx: Ctx, toks: Tok[]): string {
  const lines = ctx.src.split("\n");
  const first = toks[0], last = toks[toks.length - 1];
  if (first.line === last.line) return (lines[first.line - 1] ?? "").slice(first.col - 1);
  let out = (lines[first.line - 1] ?? "").slice(first.col - 1);
  for (let l = first.line + 1; l <= last.line; l++) out += "\n" + (lines[l - 1] ?? "");
  return out;
}

const PER_CHAR = new Set(["color", "rgbColor", "fontSize", "letterSpacing", "rotate", "opacity", "boldWeight"]);

function referencesChar(expr: string): boolean {
  return /\b(char_pos|char_code|total_chars|char)\b/.test(expr);
}

function splitChars(text: string): string[] {
  return Array.from(text);
}

interface PendingStyle { css: Record<string, string | number> }

function applyStyle(name: string, args: Value[], rawArgs: string[]): PendingStyle | null {
  const css: Record<string, string | number> = {};
  const a = args.map((v) => v);
  switch (name) {
    case "bold": {
      const w = a[0] !== undefined ? num(a[0]) : 700;
      css.fontWeight = w;
      return { css };
    }
    case "fontWeight": css.fontWeight = num(a[0]); return { css };
    case "italic": css.fontStyle = "italic"; return { css };
    case "fontStyle": css.fontStyle = str(a[0]); return { css };
    case "underline": css.textDecoration = "underline"; return { css };
    case "strikethrough": css.textDecoration = "line-through"; return { css };
    case "overline": css.textDecoration = "overline"; return { css };
    case "font": css.fontFamily = str(a[0]); return { css };
    case "fontSize": css.fontSize = num(a[0]) + "px"; return { css };
    case "fontVariant": css.fontVariant = str(a[0]); return { css };
    case "letterSpacing": css.letterSpacing = num(a[0]) + "px"; return { css };
    case "wordSpacing": css.wordSpacing = num(a[0]) + "px"; return { css };
    case "lineHeight": css.lineHeight = num(a[0]); return { css };
    case "textTransform": css.textTransform = str(a[0]); return { css };
    case "smallCaps": css.fontVariant = "small-caps"; return { css };
    case "superscript": css.verticalAlign = "super"; css.fontSize = "0.8em"; return { css };
    case "subscript": css.verticalAlign = "sub"; css.fontSize = "0.8em"; return { css };
    case "textIndent": css.textIndent = num(a[0]) + "px"; return { css };
    case "decorationColor": { const c = cssColor(a[0]); if (c) css.textDecorationColor = c; return { css }; }
    case "decorationStyle": css.textDecorationStyle = str(a[0]); return { css };
    case "color": {
      if (a.length >= 3 && !cssColor(a[0])) { css.color = "rgb(" + Math.round(num(a[0])) + "," + Math.round(num(a[1])) + "," + Math.round(num(a[2])) + ")"; return { css }; }
      const c = cssColor(a[0]); if (c) css.color = c; return { css };
    }
    case "background": { const c = cssColor(a[0]); if (c) css.background = c; return { css }; }
    case "opacity": css.opacity = num(a[0]); return { css };
    case "brightness": css.filter = "brightness(" + num(a[0]) + ")"; return { css };
    case "contrast": css.filter = "contrast(" + num(a[0]) + ")"; return { css };
    case "saturation": css.filter = "saturate(" + num(a[0]) + ")"; return { css };
    case "textShadow": css.textShadow = num(a[0]) + "px " + num(a[1]) + "px " + num(a[2]) + "px " + (cssColor(a[3]) ?? "#000"); return { css };
    case "glow": css.textShadow = "0 0 " + Math.round(num(a[1]) * 10) + "px " + (cssColor(a[0]) ?? "#fff"); return { css };
    case "gradient": {
      const cols = (Array.isArray(a[0]) ? a[0] : a).map((c) => cssColor(c)).filter(Boolean);
      const deg = num(a[1] ?? 90);
      if (cols.length >= 2) css.backgroundImage = "linear-gradient(" + deg + "deg, " + cols.join(", ") + ")";
      return { css };
    }
    case "blur": css.filter = "blur(" + num(a[0]) + "px)"; return { css };
    case "invert": css.filter = "invert(1)"; return { css };
    case "filter": css.filter = str(a[0]); return { css };
    case "blendMode": css.mixBlendMode = str(a[0] as string); return { css };
    case "align": case "left": case "right": case "center": case "justify": {
      const mode = name === "align" ? str(a[0]) : name;
      css.display = "block"; css.textAlign = mode; return { css };
    }
    case "direction": css.direction = str(a[0]); return { css };
    case "wrap": css.whiteSpace = bool(a[0]) ? "normal" : "nowrap"; return { css };
    case "whiteSpace": css.whiteSpace = str(a[0]); return { css };
    case "wordBreak": css.wordBreak = str(a[0]); return { css };
    case "hyphens": css.hyphens = str(a[0]); return { css };
    case "textOverflow": css.textOverflow = str(a[0]); return { css };
    case "margin": css.margin = num(a[0]) + "px " + num(a[1]) + "px " + num(a[2]) + "px " + num(a[3]) + "px"; css.display = "inline-block"; return { css };
    case "padding": css.padding = num(a[0]) + "px " + num(a[1]) + "px " + num(a[2]) + "px " + num(a[3]) + "px"; css.display = "inline-block"; return { css };
    case "width": css.display = "inline-block"; css.width = num(a[0]) + "px"; return { css };
    case "height": css.display = "inline-block"; css.height = num(a[0]) + "px"; return { css };
    case "minWidth": css.minWidth = num(a[0]) + "px"; return { css };
    case "maxWidth": css.maxWidth = num(a[0]) + "px"; return { css };
    case "minHeight": css.minHeight = num(a[0]) + "px"; return { css };
    case "maxHeight": css.maxHeight = num(a[0]) + "px"; return { css };
    case "offset": css.position = "relative"; css.left = num(a[0]) + "px"; css.top = num(a[1]) + "px"; return { css };
    case "translate": css.transform = "translate(" + num(a[0]) + "px, " + num(a[1]) + "px)"; css.display = "inline-block"; return { css };
    case "rotate": css.transform = "rotate(" + num(a[0]) + "deg)"; css.display = "inline-block"; return { css };
    case "scale": css.transform = "scale(" + num(a[0]) + ", " + num(a[1] ?? a[0]) + ")"; css.display = "inline-block"; return { css };
    case "skew": css.transform = "skew(" + num(a[0]) + "deg, " + num(a[1] ?? 0) + "deg)"; css.display = "inline-block"; return { css };
    case "zIndex": css.position = "relative"; css.zIndex = Math.round(num(a[0])); return { css };
    case "position": css.position = str(a[0]); return { css };
    case "display": css.display = str(a[0]); return { css };
    case "overflow": css.overflow = str(a[0]); return { css };
    case "verticalAlign": css.verticalAlign = str(a[0]); return { css };
    case "writingMode": css.writingMode = str(a[0]); return { css };
    case "outline": css.outline = num(a[0]) + "px solid " + (cssColor(a[1]) ?? "#000"); return { css };
    case "textStroke": css.WebkitTextStroke = num(a[0]) + "px " + (cssColor(a[1]) ?? "#000"); return { css };
    case "animationDuration": css.transitionDuration = num(a[0]) + "ms"; return { css };
    case "animationDelay": css.transitionDelay = num(a[0]) + "ms"; return { css };
    case "animate": css.transition = str(a[0]) + " " + num(a[3]) + "ms ease"; return { css };
    case "transition": css.transition = str(a[0]) + " " + num(a[1]) + "ms " + str(a[2] ?? "ease"); return { css };
    default: return null;
  }
}

// render the inside of a content block as a sub-program (nested calls, strings, declarations)
function execContent(ctx: Ctx, raw: string, line: number): Segment[] {
  const child: Ctx = {
    vars: ctx.vars,
    segments: [],
    errors: ctx.errors,
    warnings: ctx.warnings,
    src: raw,
    file: ctx.file,
    charVars: new Map(ctx.charVars),
  };
  const toks = tokenize(raw);
  let cur: Tok[] = [];
  let depth = 0;
  let stmtLine = toks.length ? toks[0].line : 1;
  for (const t of toks) {
    if (cur.length === 0) stmtLine = t.line;
    if (t.type === "OP" && (t.value === "(" || t.value === "[")) depth++;
    if (t.type === "OP" && (t.value === ")" || t.value === "]")) depth--;
    if (t.type === "NEWLINE" && depth <= 0) {
      execStatement(child, cur, stmtLine, true);
      cur = [];
      depth = 0;
      continue;
    }
    cur.push(t);
  }
  if (cur.length) execStatement(child, cur, stmtLine, true);
  return child.segments;
}

function renderStructural(ctx: Ctx, name: string, args: Value[], rawArgs: string[], style: Record<string, string | number>, line: number, col: number) {
  switch (name) {
    case "newline": ctx.segments.push({ text: "\n", style: { whiteSpace: "pre-wrap", ...style } }); return true;
    case "tab": ctx.segments.push({ text: "\t", style: { whiteSpace: "pre-wrap", ...style } }); return true;
    case "divider": ctx.segments.push({ text: "\n\u2500" + "\u2500".repeat(Math.round(num(args[0]) / 2 || 30)), style: { color: cssColor(args[1]) ?? "#999", ...style } }); return true;
    case "quote": ctx.segments.push({ text: contentText(rawArgs[rawArgs.length - 1] ?? ""), style: { borderLeft: "3px solid #999", paddingLeft: "0.75rem", display: "block", fontStyle: "italic", ...style } }); return true;
    case "code": ctx.segments.push({ text: str(args[0]), style: { fontFamily: "monospace", background: "#f4f4f4", padding: "0.5rem", display: "block", whiteSpace: "pre-wrap", ...style } }); return true;
    case "inlineCode": ctx.segments.push({ text: str(args[0]), style: { fontFamily: "monospace", background: "#f4f4f4", padding: "0 0.25rem", ...style } }); return true;
    case "paragraph": case "block": case "group": case "span": case "scope":
      ctx.segments.push({ text: contentText(rawArgs[rawArgs.length - 1] ?? ""), style: { display: name === "span" || name === "group" ? "inline" : "block", ...style } });
      return true;
    default: return false;
  }
}

// split top-level commas outside any () or []
function splitTop(s: string): string[] {
  const parts: string[] = [];
  let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    if (ch === "," && depth === 0) { parts.push(cur); cur = ""; continue; }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  return parts;
}

// list([item, item, ...]) or list(item, item, ...): render each item as content, bulleted
function renderList(ctx: Ctx, rawArgs: string[], line: number) {
  let itemRaws: string[] = [];
  if (rawArgs.length === 1) {
    const joined = rawArgs[0].trim();
    const m = /^\[([\s\S]*)\]$/.exec(joined);
    itemRaws = m ? splitTop(m[1]) : [joined];
  } else itemRaws = rawArgs;
  for (const item of itemRaws) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const segs = execContent(ctx, trimmed, line);
    if (segs.length === 0) continue;
    segs[0] = { ...segs[0], text: "\n\u2022 " + segs[0].text };
    for (const s of segs) ctx.segments.push(s);
  }
}

// ---------- statement execution ----------

function execStatement(ctx: Ctx, toks: Tok[], line: number, emit = false) {
  if (toks.length === 0) return;
  const first = toks[0];
  // let / const declaration
  if (first.type === "IDENT" && (first.value === "let" || first.value === "const") && toks[1]?.type === "IDENT") {
    const name = toks[1].value;
    const p = new ExprParser(toks.slice(2), ctx);
    if (p.peek()?.value === "=") p.pos++;
    const value = p.parseExpr(line);
    ctx.vars.set(name, { value, mutable: first.value === "let" });
    return;
  }
  if (first.type === "IDENT" && toks[1]?.value === "=") {
    const name = first.value;
    const existing = ctx.vars.get(name);
    if (existing && !existing.mutable) { err(ctx, line, first.col, "Cannot reassign immutable const variable '" + name + "'"); return; }
    const p = new ExprParser(toks.slice(1), ctx);
    p.pos++; // skip =
    const value = p.parseExpr(line);
    if (existing) existing.value = value;
    else ctx.vars.set(name, { value, mutable: true });
    return;
  }
  if (first.type === "IDENT" && toks[1]?.value === "(") {
    execCall(ctx, toks.slice(1), first.value, line, first.col, emit);
    return;
  }
  if (first.type === "STRING" || first.type === "FSTRING") {
    // reconstruct the exact source text so punctuation and spacing survive
    let t = rawSlice(ctx, toks).trim();
    const hasF = t.includes("''") || t.includes("\u2019\u2019");
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("\u201c") && t.endsWith("\u201d"))) t = t.slice(1, -1);
    if (hasF) t = t.replace(/(?:''|\u2019\u2019)([^'\u2019]*)(?:''|\u2019\u2019)/g, (_, inner) => formatString(ctx, inner, line));
    if (t) ctx.segments.push({ text: t, style: {} });
    return;
  }
  if (first.type === "CONTENT") {
    const segs = execContent(ctx, first.value, line);
    for (const s of segs) ctx.segments.push(s);
    return;
  }
  // bare text line: keep the full source line, punctuation included
  const text = bareSlice(ctx, toks);
  if (text.trim()) ctx.segments.push({ text, style: {} });
}

function execCall(ctx: Ctx, argToks: Tok[], name: string, line: number, col: number, emit = false) {
  let callDepth = 0;
  let callClose: Tok | undefined;
  for (const token of argToks) {
    if (token.type === "OP" && token.value === "(") callDepth++;
    else if (token.type === "OP" && token.value === ")") {
      callDepth--;
      if (callDepth === 0) {
        callClose = token;
        break;
      }
    }
  }
  const range = callRange(argToks[0], callClose);
  // split top-level args by commas; argToks[0] is the call's opening paren
  const argTokLists: Tok[][] = [];
  const rawArgs: string[] = [];
  let cur: Tok[] = [];
  let depth = 1;
  for (let i = 1; i < argToks.length; i++) {
    const t = argToks[i];
    if (t.type === "OP" && (t.value === "(" || t.value === "[")) depth++;
    else if (t.type === "OP" && t.value === ")") { depth--; if (depth <= 0) break; }
    else if (t.type === "OP" && t.value === "]") depth--;
    if (t.type === "OP" && t.value === "," && depth === 1) {
      if (cur.length) { argTokLists.push(cur); rawArgs.push(rawSlice(ctx, cur)); }
      cur = [];
      continue;
    }
    cur.push(t);
  }
  if (cur.length) { argTokLists.push(cur); rawArgs.push(rawSlice(ctx, cur)); }

  if (name === "list") { renderList(ctx, rawArgs, line); return; }

  // evaluate args; a lone {...} arg is content text, the last content arg is THE content
  const valueArgs: Value[] = [];
  for (let i = 0; i < argTokLists.length; i++) {
    const tl = argTokLists[i];
    if (tl.length === 1 && tl[0].type === "CONTENT") { valueArgs.push(contentText(tl[0].value)); continue; }
    const p = new ExprParser(tl, ctx);
    valueArgs.push(p.parseExpr(line));
  }
  const lastList = argTokLists[argTokLists.length - 1];
  const contentRaw = lastList && lastList.some((t) => t.type === "CONTENT") ? rawArgs[rawArgs.length - 1] : null;

  // structural operations organize content directly
  if (renderStructural(ctx, name, valueArgs, rawArgs, {}, line, col)) return;

  if (name === "iterator") {
    // iterator(start, step, symbol, content): per-char with symbol bound
    const start = num(valueArgs[0]), step = num(valueArgs[1]), symbol = str(valueArgs[2]);
    const text = contentRaw !== null ? contentText(contentRaw) : str(valueArgs[3] ?? "");
    const chars = splitChars(text);
    chars.forEach((ch, idx) => {
      ctx.charVars.set(symbol, start + step * idx);
      ctx.charVars.set("char_pos", idx);
      ctx.charVars.set("char", ch);
      ctx.charVars.set("char_code", ch.codePointAt(0) ?? 0);
      ctx.charVars.set("total_chars", chars.length);
      ctx.segments.push({ text: ch, style: {} });
    });
    ctx.charVars.clear();
    return;
  }

  if (name === "repeat") {
    const count = Math.max(0, Math.min(200, Math.round(num(valueArgs[1] ?? valueArgs[0]))));
    const text = contentRaw !== null ? contentText(contentRaw) : "";
    for (let i = 0; i < count; i++) ctx.segments.push({ text, style: {} });
    return;
  }

  if (name === "warning") { warn(ctx, str(valueArgs[0])); return; }
  if (name === "debug") { ctx.segments.push({ text: "[debug] " + str(valueArgs[0]), style: { color: "#888", fontFamily: "monospace", fontSize: "0.8rem" } }); return; }
  if (name === "assert") { if (!bool(valueArgs[0])) err(ctx, line, col, "Assertion failed: " + str(valueArgs[1]), range); return; }
  if (name === "error") { err(ctx, line, col, str(valueArgs[0]), range); return; }
  if (name === "set") { const n = str(valueArgs[0]); const v = ctx.vars.get(n); if (v && v.mutable) v.value = valueArgs[1]; else err(ctx, line, col, "set: variable '" + n + "' is not mutable", range); return; }
  if (name === "unset") { ctx.vars.delete(str(valueArgs[0])); return; }
  if (name === "output" || name === "render") { if (contentRaw !== null) { const segs = execContent(ctx, contentRaw, line); for (const s of segs) ctx.segments.push(s); } return; }
  if (name === "flush" || name === "clear" || name === "stop" || name === "skip") return;
  if (name === "capabilities" || name === "isSupported" || name === "noise") return;

  // styling function with content: render the content as a sub-program, then style it
  if (contentRaw !== null) {
    const styleFn = applyStyle(name, valueArgs.slice(0, -1), rawArgs.slice(0, -1));
    if (styleFn) {
      const inner = execContent(ctx, contentRaw, line);
      const needsPerChar = rawArgs.slice(0, -1).some((r) => referencesChar(r)) || ctx.charVars.size > 0;
      if (needsPerChar) {
        for (const seg of inner) {
          const chars = splitChars(seg.text);
          chars.forEach((ch, idx) => {
            ctx.charVars.set("char_pos", idx);
            ctx.charVars.set("char", ch);
            ctx.charVars.set("char_code", ch.codePointAt(0) ?? 0);
            ctx.charVars.set("total_chars", chars.length);
            // re-evaluate numeric args per char
            const perArgs: Value[] = [];
            for (let i = 0; i < argTokLists.length - 1; i++) {
              const p = new ExprParser(argTokLists[i], ctx);
              perArgs.push(p.parseExpr(line));
            }
            const s = applyStyle(name, perArgs, rawArgs.slice(0, -1));
            ctx.segments.push({ text: ch, style: { ...seg.style, ...(s ? s.css : {}) } });
          });
        }
        ctx.charVars.clear();
      } else {
        for (const seg of inner) ctx.segments.push({ text: seg.text, style: { ...seg.style, ...styleFn.css } });
      }
      return;
    }
  }

  // pure/command function: compute the value; inside content the value becomes text
  const v = callMath(ctx, name, valueArgs, line, col, range);
  if (v === (undefined as unknown as Value)) {
    err(ctx, line, col, "Unknown function '" + name + "'", range);
    return;
  }
  if (emit && (typeof v === "string" || isColor(v) || typeof v === "boolean")) {
    ctx.segments.push({ text: str(v), style: {} });
  }
}

// ---------- main entry ----------

export function renderSnccs(source: string): SnccsResult {
  const ctx: Ctx = {
    vars: new Map(),
    segments: [],
    errors: [],
    warnings: [],
    src: source,
    file: "document.snccs",
    charVars: new Map(),
  };
  const toks = tokenize(source);
  // group tokens into statements at NEWLINE boundaries (depth 0)
  let cur: Tok[] = [];
  let depth = 0;
  let stmtLine = toks.length ? toks[0].line : 1;
  for (const t of toks) {
    if (cur.length === 0) stmtLine = t.line;
    if (t.type === "OP" && (t.value === "(" || t.value === "[")) depth++;
    if (t.type === "OP" && (t.value === ")" || t.value === "]")) depth--;
    if (t.type === "NEWLINE" && depth <= 0) {
      execStatement(ctx, cur, stmtLine);
      cur = [];
      depth = 0;
      continue;
    }
    cur.push(t);
  }
  if (cur.length) execStatement(ctx, cur, stmtLine);
  return { segments: ctx.segments, errors: ctx.errors, warnings: ctx.warnings };
}