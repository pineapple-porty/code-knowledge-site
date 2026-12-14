# Simple Non-Cascading Color Script (SNCCS)

## Version 0.2 — Language and Runtime Specification

**Document purpose:** Official implementation specification for SNCCS runtimes.
**Language type:** Domain-Specific Language (DSL) · **Version:** 0.2

---

# 1. Introduction

## 1.1 Purpose
SNCCS is a DSL designed to process and render text with styling, formatting, and other visual properties. It is not a general-purpose language: it describes how text should appear and how it should be processed before rendering. Source files are interpreted by a runtime, which translates instructions into whatever output suits its rendering environment (HTML+CSS, Canvas, or anything else). The implementation is not prescribed; all implementations must interpret SNCCS by the same language rules.

## 1.2 Official implementation requirements
An implementation must: follow the syntax and semantics defined here; support the functions required by its declared tier; interpret variables and types consistently; provide the complete mathematical functionality specified here; process renderable content per the rules below; and handle errors per the defined behavior. Any programming language, rendering technology, or internal architecture may be used.

## 1.3 General design
Three primary kinds of operations:

1. **Styling operations:** describe how content should look.
2. **Command operations:** calculations, iteration, manipulation, other processing.
3. **Structural operations:** how content is organized or displayed.

---

# 2. Core Syntax

## 2.1 Renderable content: {}
Curly braces identify content intended to be rendered on screen. The content inside is supplied as the **final argument** of a function that processes or renders it.

```
functionName(arguments, {"content"})
bold(900, {"Hello"})
```

The braces are the language's indication that the enclosed content is intended for screen rendering. They are not an object or array declaration.

## 2.2 Content restrictions
A renderable content block contains text, not nested function calls. Functions must not be placed inside a renderable block. Coordinated transformations are handled through command operations.

## 2.3 Text outside functions
Text outside a function call is rendered directly and without SNCCS styling. It does not automatically inherit styling from another function.

## 2.4 Function calls
Functions use parentheses and comma-separated arguments: `functionName(argument1, argument2)`. For functions that process renderable content, the content argument must be final. Pure calculation/manipulation functions require no content argument (`add(5, 10)`). Arguments must match the registered signature.

## 2.5 Strings
Two string forms:

- **Literal strings** use ordinary double quotes or typographic double quotes; both are equivalent (`"Hello"`, `“Hello”`). Literal strings are never variable-substituted, but may be styled by the operation processing them.
- **Formatted strings** use doubled apostrophes: `''Hello <name>''` (the curly form `’’Hello <name>’’` is accepted as an equivalent delimiter). They support variable substitution with `<name>` and the formatting options provided by Bash printf. A runtime must treat formatted strings as formatted values, not ordinary literals.

## 2.6 Whitespace and newlines
Whitespace and newlines are part of the source text. The runtime must preserve meaningful text content and the source's intended text structure; exact visual treatment depends on the backend.

---

# 3. Runtime and Rendering Model

## 3.1 Runtime responsibility
The runtime reads and parses source, identifies functions/arguments/renderable content, checks argument types, manages variables and temporary copies, performs calculations and command operations, applies styling, coordinates rendering, and reports errors.

## 3.2 Functions and internal processing
SNCCS functions are instructions to the runtime. They need not return HTML, CSS, or Canvas instructions to the programmer. The runtime may create internal objects, intermediate representations, or rendering instructions; these are implementation details not exposed as SNCCS values.

## 3.3 Rendering backends
Any suitable backend may be used; internal representations may differ, but the meaning of an instruction must be preserved as closely as the environment permits.

## 3.4 Backend compatibility
Implementations should expose supported capabilities. When a backend cannot reproduce an effect, the runtime should: use an equivalent supported behavior; use a documented fallback; or report an unsupported-feature warning/error. It must not silently reinterpret an instruction as an unrelated operation.

---

# 4. Variables

## 4.1 Declaration
```
let X = 5      // mutable
const Y = 10   // immutable
```

## 4.2 Automatic type inference
The runtime determines the type when reading the declaration (`let X = 5` may internally be `let X: i32 = 5`). Programmers cannot annotate types manually.

## 4.3 Persistent variables
Main-scope variables persist beyond function calls until changed, removed, or the program ends. A mutable main variable may only be modified outside a function call; a function must not directly modify the original persistent main variable.

## 4.4 Temporary variable copies
| Prefix | Meaning |
| --- | --- |
| @ | Creates a mutable temporary copy. |
| $ | Creates an immutable temporary copy. |

Copies exist only while the relevant call is processed and are discarded when it finishes. Modifying a copy never modifies the original.

## 4.5 Deep copying
Deep copying is permitted; nested objects and collections must also be copied rather than referenced.

## 4.6 Variable scope
The runtime must distinguish persistent main variables, temporary mutable copies, temporary immutable copies, and runtime-provided variables. Temporary copies are local to the call that created them.

## 4.7 Predefined character variables
When a function processes renderable text, the runtime can expose individual characters (conceptually `char[]`), accessible only within the owning function or processing operation. They must not automatically become persistent globals.

---

# 5. Types

## 5.1 Standard types
| Type | Description | Example |
| --- | --- | --- |
| i32 | 32-bit signed integer | 12 |
| i64 | 64-bit signed integer | 120000 |
| f32 | 32-bit floating-point | 1.5 |
| f64 | 64-bit floating-point | 1.2345 |
| u8 | Unsigned 8-bit integer | 255 |
| bool | Boolean | true |
| string | Text string | "Hello" |
| char | Individual Unicode character | "A" |
| color | Parsed color value | #FF0000 |
| array<T> | Collection of T | array<i32> |
| object | Structured property collection | Object value |
| null | Absence of a value | null |
| any | Any supported SNCCS value | 5 |
| function | Callable SNCCS operation | add |
| iterator<T> | Iterator yielding T | iterator<f64> |
| duration | Time duration | 500ms |
| length | Measurement value | 12px |
| angle | Angular measurement | 45deg |
| enum<T> | Value from a predefined set | enum<alignment> |

## 5.2 Additional runtime types
style, output, alignment (left/right/center/justify), fontWeight (100–900), fontFamily, fontStyle (normal/italic/oblique), textTransform (uppercase/lowercase/capitalize/none), direction (ltr/rtl), displayMode (inline/block/inline-block/none/flex), positionMode (static/relative/absolute/fixed/sticky), overflowMode (visible/hidden/scroll/auto), easing, colorSpace (RGB/RGBA/HSL/HSLA/HEX), unicodeForm (NFC/NFD/NFKC/NFKD), error, type.

## 5.3 Type notation
`?` optional argument · `...` variadic · `T` generic · `->` internal result type · `A | B` either type. A result type describes the internal value or instruction produced for the runtime, not necessarily a conventional return value.

## 5.4 Type validation
The runtime must validate function arguments and report errors for mismatches. It may perform reasonable inference and conversion where permitted, and must not silently accept incompatible values.

---

# 6. Command Operations

Command operations perform calculations, iteration, character manipulation, conditionals, collection processing, variable manipulation, and coordination of multiple processing steps. The runtime may generate intermediate instructions and use internal bootstrapping. For example, `iterator(12, 2, "num", {"Hello"})` may conceptually behave like a per-character sequence `bold(12, {"H"}) bold(14, {"e"}) ... ` — illustrative only; any internal mechanism is acceptable.

---

# 7. Iteration and Character Processing

## 7.1 Iterator
```
iterator(start: f64, step: f64, symbol: string, content: output)
```
start is the initial value, step the per-iteration change, symbol the variable name for the current value, and content the renderable content. Each character is processed individually with the current iteration value available to internal processing.

## 7.2 Character values
The current character and iteration value are temporary and are not written into persistent main scope.

## 7.3 Character interpretation
The runtime must use Unicode-aware character processing rather than assuming one byte per character, and should document how multi-code-point visible characters are treated during iteration.

## 7.4 Other iteration operations
foreach, map, filter, reduce and similar collection operations must follow their registered argument and type definitions.

---

# 8. Error Handling

## 8.1 General behavior
Errors occur when an instruction cannot be interpreted or executed correctly (wrong types, undefined variables, invalid math, malformed syntax, unsupported operations).

## 8.2 Default error behavior
By default an error must not terminate the whole program: detect, report, skip the problematic operation, and continue where possible. A stop-on-error mode may also be provided.

## 8.3 Error location
An error report must identify the file, line, character position, and a description of the error.

## 8.4 Error report format
```
ERROR: in file <file name> at ln <line> on ch <character>

|1  # Line number
|2  sourceCodeSnippet("An error happened on this line")
|3  -----------------~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

<message>.
```

## 8.5 Error isolation
An error should affect only the smallest reasonable operation; unrelated content must not be discarded unnecessarily.

## 8.6 Warnings
Warnings indicate non-fatal problems (fallbacks, backend limitations, formatting issues) and must be distinguishable from errors.

---

# 9. Function Registry

Signatures describe expected arguments and internal result types. Functions that process renderable content take that content as their final argument (content: output). Pure functions take no content argument.

## 9.1 Typography
bold(weight: fontWeight = 700, content) · italic(content) · underline(content) · strikethrough(content) · overline(content) · font(family: fontFamily, content) · fontSize(size: length, content) · fontWeight(weight, content) · fontStyle(style, content) · fontVariant(variant: string, content) · letterSpacing(amount: length, content) · wordSpacing(amount: length, content) · lineHeight(amount: f64 | length, content) · textTransform(mode: textTransform, content) · smallCaps(content) · superscript(content) · subscript(content) · textIndent(amount: length, content) · writingMode(mode: string, content) · decorationColor(value: color, content) · decorationStyle(value: string, content) · decorationThickness(amount: length, content)

## 9.2 Color and Appearance
color(value: color, content) · background(value: color, content) · opacity(value: f32, content) · brightness(value: f32, content) · contrast(value: f32, content) · saturation(value: f32, content) · textShadow(x, y, blur: length, value: color, content) · textStroke(width: length, value: color, content) · glow(value: color, intensity: f32, content) · outline(width: length, value: color, content) · gradient(colors: array<color>, direction: angle, content) · invert(content) · blur(amount: length, content) · filter(effect: string, content) · blendMode(mode: string, content) · mask(source: string, content) · clip(shape: string, content)

## 9.3 Alignment and Text Layout
align(alignment, content) · left/right/center/justify(content) · verticalAlign(alignment: string, content) · direction(mode: direction, content) · wrap(mode: bool, content) · whiteSpace(mode: string, content) · wordBreak(mode: string, content) · textOverflow(mode: string, content) · hyphens(mode: string, content)

## 9.4 Layout and Positioning
margin(top, right, bottom, left: length, content) · padding(top, right, bottom, left: length, content) · width/height/minWidth/maxWidth/minHeight/maxHeight(value: length, content) · position(type: positionMode, content) · offset(x, y: length, content) · zIndex(value: i32, content) · display(type: displayMode, content) · overflow(mode: overflowMode, content) · rotate(degrees: angle, content) · scale(x, y: f32, content) · translate(x, y: length, content) · skew(x, y: angle, content) · perspective(value: length, content)

## 9.5 Containers and Structural Elements
group(content) · span(content) · block(content) · paragraph(content) · newline() · tab() · divider(width: length, value: color) · list(items: array<output>) · listItem(content) · quote(content) · code(content: string, language: string) · inlineCode(content: string)

## 9.6 Animation and Transitions
animate(property: string, from: any, to: any, duration: duration, content) · transition(property: string, duration: duration, easing, content) · fadeIn/fadeOut(duration: duration, content) · animationDelay(duration, content) · animationRepeat(count: i32, content) · animationDirection(direction: string, content) · animationEasing(type: easing, content) · animationDuration(duration, content) · animationPause/animationResume/animationStop(content)

## 9.7 Iteration and Character Manipulation
iterator(start: f64, step: f64, symbol: string, content) · foreach(collection: array<any>, operation: function) · map(collection, operation) · filter(collection, condition) · reduce(collection, operation, initial) · range(start: f64, end: f64, step: f64) · repeat(content, count: i32) · reverse(content: string) · shuffle(collection) · first(collection) · last(collection) · at(collection, index: i32) · slice(collection, start: i32, end: i32) · split(value: string, delimiter: string) · join(collection: array<string>, delimiter: string) · replace(value, target, replacement: string) · every(collection, condition) · some(collection, condition)

## 9.8 Mathematical Operations (required in every tier)
add(a, b: f64) -> f64 · subtract(a, b) -> f64 · multiply(a, b) -> f64 · divide(a, b) -> f64 · modulo(a, b) -> f64 · power(base, exponent) -> f64 · sqrt(value) -> f64 · abs(value) -> f64 · min(a, b) -> f64 · max(a, b) -> f64 · round(value) -> i64 · floor(value) -> i64 · ceil(value) -> i64 · clamp(value, min, max) -> f64 · lerp(start, end, amount) -> f64 · sin(angle) -> f64 · cos(angle) -> f64 · tan(angle) -> f64 · log(value, base) -> f64 · random(min, max) -> f64 · randomChoice(values: array<any>) -> any · seed(value: i64) · noise(value) -> f64

## 9.9 Conditional and Logical Operations
if(condition: bool, trueValue: any, falseValue: any) -> any · equals(a, b) -> bool · notEquals(a, b) -> bool · greaterThan(a, b) -> bool · lessThan(a, b) -> bool · greaterEqual(a, b) -> bool · lessEqual(a, b) -> bool · and(a, b) -> bool · or(a, b) -> bool · not(value) -> bool · isEven(value: i64) -> bool · isOdd(value: i64) -> bool · isEmpty(value: string | array<any>) -> bool · isNull(value) -> bool · isNumber(value) -> bool · isString(value) -> bool

## 9.10 Color Mathematics
rgb(r, g, b: u8) -> color · rgba(r, g, b: u8, a: f32) -> color · hsl(h, s, l: f32) -> color · hsla(h, s, l, a: f32) -> color · hex(value: string) -> color · mixColor(color1, color2: color, amount: f32) -> color · lighten(value: color, amount: f32) -> color · darken(value: color, amount: f32) -> color · saturate(value: color, amount: f32) -> color · desaturate(value: color, amount: f32) -> color · hueRotate(value: color, degrees: angle) -> color · complement(value: color) -> color · colorAlpha(value: color, alpha: f32) -> color

## 9.11 String Processing and Analysis
length(value: string | array<any>) -> i32 · charCount(value: string) -> i32 · wordCount(value) -> i32 · lineCount(value) -> i32 · indexOf(value, target) -> i32 · lastIndexOf(value, target) -> i32 · contains(value, target) -> bool · startsWith(value, target) -> bool · endsWith(value, target) -> bool · toString(value: any) -> string · toNumber(value: string) -> f64 · trim(value) -> string · padStart(value, length: i32, character: char) -> string · padEnd(value, length: i32, character: char) -> string · normalize(value: string, form: unicodeForm) -> string · uppercase(value) -> string · lowercase(value) -> string · capitalize(value) -> string

## 9.12 Variable and Type Management
typeOf(value: any) -> type · cast(value: any, target: type) -> any · copy(value: any) -> any · reference(value: any) -> any · isDefined(name: string) -> bool · isMutable(name: string) -> bool · set(name: string, value: any) · unset(name: string) · scope(content) · constant(value: any) -> any

## 9.13 Error Handling and Debugging
error(message: string) -> error · warning(message: string) · assert(condition: bool, message: string) · debug(value: any) · inspect(value: any) -> object · try(operation: function, fallback: any) -> any · validate(value: any, expected: type) -> bool · isError(value) -> bool · errorCode(value: error) -> string · errorMessage(value: error) -> string

## 9.14 Formatting, Parsing and Encoding
format(template: string, values: array<any>) -> string · parse(value: string) -> any · escape(value) -> string · unescape(value) -> string · sanitize(value) -> string · encode(value: string, format: string) -> string · decode(value: string, format: string) -> string

## 9.15 Runtime and Output
output(content) · render(content) · flush() · clear() · stop() · skip() · version() -> string · platform() -> string · capabilities() -> array<string> · isSupported(feature: string) -> bool

---

# Part II — Implementation Tiers

## 10. Implementation Overview
Three tiers: **Small**, **Medium**, **Large**. They determine the amount of functionality, not the fundamental behavior of the language. **All three tiers must provide identical mathematical functionality.**

## 10.1 Small
Minimal version: basic text rendering, essential typography, basic colors, basic layout, basic structural elements, essential string processing, basic command operations, variable handling, character iteration, the complete standard mathematical function set, basic type validation, standard error handling. Minimal dependencies and a relatively small runtime.

## 10.2 Medium
Expands Small: additional typography, more advanced color and appearance controls, additional alignment and layout options, more structural elements, additional string-processing functions, more extensive command operations, and the complete mathematical set with identical behavior.

## 10.3 Large
Complete implementation: all Medium functionality, the complete Full Function Registry, advanced typography, advanced visual effects, extensive layout and positioning, animation and transitions, extensive string manipulation, advanced iteration and collection processing, extended variable and type management, debugging and runtime utilities, and the complete mathematical set.

## 10.4 Tier compatibility
Tiers must not introduce different syntax. A source file must use the same fundamental SNCCS syntax regardless of tier. A runtime must identify its tier and should make capabilities discoverable.

## 10.5 Mathematical consistency
A Small implementation must not have fewer mathematical functions than a Large one. All tiers must support section 9.8 with identical names, argument types, meaning, result types, and error behavior.

## 10.6 Function availability
Small and Medium provide progressively larger subsets of the styling and processing registry. A runtime must not advertise unsupported functions; unsupported functions must be reported through error or capability reporting. The exact Small/Medium allocation of non-mathematical functions may be maintained in the implementation's tier registry, provided the tier definitions are respected.

---

# Part III — Type-System and Runtime Rules

# 11. Numeric Rules
i32/i64 are signed whole numbers and must not accept fractional values without explicit conversion. f32/f64 may accept whole-number values where safely convertible. u8 covers 0–255; out-of-range values must be rejected or handled through an explicitly defined conversion. Mathematical functions must behave consistently across tiers; numeric operations should return f64 unless specified otherwise. Division by zero must produce a runtime error; the runtime must not silently return an arbitrary value.

# 12. Optional and Generic Arguments
Optional arguments must have explicit defaults (e.g. `bold(weight: fontWeight = 700, content)`; default weight 700). Functions such as map() and filter() should support generics: `map<T, U>(collection: array<T>, operation: function(T) -> U)`; input and output types need not match. Union types (`length(value: string | array<any>) -> i32`) require the value to match at least one permitted type.

# 13. Runtime Function Categories
| Category | Purpose |
| --- | --- |
| Styling | Visual modifications to content. |
| Command | Calculations, iteration, other processing. |
| Structural | How content is organized. |
| Utility | Runtime and value-management functionality. |
| Mathematical | Numerical operations. |

Categories describe purpose, not internal implementation; implementation details need not be exposed to the SNCCS programmer.

# 14. Compatibility Between Implementations
All official implementations must interpret the language per this specification, keeping function names/meanings, argument order, type definitions, variable declarations and mutability, temporary-copy behavior, string syntax, renderable content syntax, mathematical behavior, and error-handling principles consistent. Backends (HTML+CSS, Canvas, others) do not determine the meaning of the source. Implementation-specific features must not change the interpretation of standard SNCCS source and should be documented separately.

# 15. Security and Input Handling
Renderable text must not automatically be interpreted as executable markup. User-provided strings must be handled safely; backends must escape or sanitize data where appropriate. The escape, unescape, and sanitize functions must have clearly defined behavior. A runtime must not execute arbitrary source text merely because it appears inside a string, and should use a proper parser and internal representation rather than unrestricted source evaluation.

# 16. Implementation Architecture
A runtime may include: Source Reader, Lexer/Parser, Type System, Variable Manager, Function Registry, Command Processor, Styling Processor, Renderer, and Error Handler. Components may be combined or separated; the requirement is that the resulting runtime follows the SNCCS specification.

# 17. Versioning
Version 0.2 establishes: the updated function-call syntax; the distinction between renderable content and ordinary strings; the engine-oriented processing model; persistent and temporary variable behavior; deep-copy support; character iteration and internal bootstrapping; Small/Medium/Large tiers; a shared mathematical function set across tiers; and the updated Full Function Registry. Changes that alter existing language behavior must be documented as version changes.

# 18. Final Standard Requirements
An implementation claiming SNCCS V0.2 support must:
1. recognize {} as renderable content; 2. use the final-argument convention; 3. recognize both "" and “” as equivalent literal-string delimiters; 4. recognize ''’ as the formatted-string delimiter; 5. render text outside function calls without SNCCS styling; 6. distinguish styling, command, structural, and utility operations; 7. handle rendering internally; 8. support automatic variable type inference; 9. support persistent main variables; 10. support temporary mutable copies through @; 11. support temporary immutable copies through $; 12. discard temporary copies after their owning call; 13. permit deep copying; 14. provide character-level processing for renderable content; 15. support internal processing and bootstrapping where required; 16. implement the complete standard mathematical function set in every tier; 17. follow the error-handling requirements; 18. identify its tier and supported capabilities; 19. preserve the meaning of standard SNCCS source across rendering backends; 20. implement the functions required by its declared tier.

**End of SNCCS V0.2 Specification.**

---

# Appendix — this site's runtime
The browser runtime in `src/lib/snccs.ts` is a Small/Medium-tier SNCCS implementation rendering to styled HTML/CSS text segments. It implements the core syntax ({} content, literal and formatted strings, let/const, @ and $ copies, per-character variables, iterator), the complete section 9.8 mathematical set, sections 9.9–9.11 and 9.13–9.15 (subset), the styling and structural functions of sections 9.1–9.5 that a CSS backend can express, and the standard error-report format with continue-on-error behavior. Live examples: [/snccs](/snccs).