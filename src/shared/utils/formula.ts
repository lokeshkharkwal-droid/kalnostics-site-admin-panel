/* Ported verbatim from the business FE (kaltros-fe `src/utils/formula.ts`) — keep the two (and the backend
   `src/common/utils/formula`) in step. */
/**
 * Frontend mirror of the backend dynamic/calculated-parameter formula engine
 * (`kalnostics-new/src/common/utils/formula`). Kept in lock-step with it so the
 * Master Data formula builder can validate a formula and the technician's
 * "Enter Results" grid can live-preview a computed value using exactly the same
 * rules the backend applies authoritatively on save.
 *
 * A formula is an infix arithmetic expression over parameter-code identifiers,
 * numeric literals and the operators `+ - * / % ** // ( )` (`^` is an alias for
 * `**`, plus unary minus). `**`/`^` bind tightest and are right-associative;
 * `% //` share the `* /` precedence tier. Pure — no `eval`/`Function`;
 * identifiers only resolve against the supplied value map.
 */

export type FormulaEvalError =
  | "INVALID_SYNTAX"
  | "UNKNOWN_REF"
  | "MISSING_INPUT"
  | "NON_NUMERIC"
  | "DIV_ZERO";

export type FormulaEvalResult =
  | { ok: true; value: number }
  | { ok: false; error: FormulaEvalError; ref?: string };

export interface FormulaParam {
  code: string;
  isCalculated: boolean;
  formula?: string | null;
}

export const MAX_FORMULA_LENGTH = 500;

type TokenType = "number" | "ident" | "op" | "lparen" | "rparen";
interface Token {
  type: TokenType;
  value: string;
}

const IDENT_OR_DIGIT = /[A-Za-z0-9_]/;
const ALL_DIGITS = /^[0-9]+$/;

/** Split a formula string into tokens, or return null on an illegal character. */
export function tokenize(input: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  const n = input.length;
  while (i < n) {
    const ch = input[i]!;
    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
      i++;
      continue;
    }
    // Two-character operators must be matched before their single-char prefixes.
    if (ch === "*" && input[i + 1] === "*") {
      tokens.push({ type: "op", value: "**" });
      i += 2;
      continue;
    }
    if (ch === "/" && input[i + 1] === "/") {
      tokens.push({ type: "op", value: "//" });
      i += 2;
      continue;
    }
    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "%" || ch === "^") {
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }
    if (ch === "(") {
      tokens.push({ type: "lparen", value: ch });
      i++;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "rparen", value: ch });
      i++;
      continue;
    }
    if (IDENT_OR_DIGIT.test(ch)) {
      let j = i;
      while (j < n && IDENT_OR_DIGIT.test(input[j]!)) j++;
      let run = input.slice(i, j);
      if (ALL_DIGITS.test(run)) {
        if (j < n && input[j] === "." && j + 1 < n && ALL_DIGITS.test(input[j + 1]!)) {
          let k = j + 1;
          while (k < n && ALL_DIGITS.test(input[k]!)) k++;
          run = input.slice(i, k);
          j = k;
        }
        tokens.push({ type: "number", value: run });
      } else {
        tokens.push({ type: "ident", value: run });
      }
      i = j;
      continue;
    }
    return null;
  }
  return tokens;
}

type BinaryOp = "+" | "-" | "*" | "/" | "%" | "**" | "//";
type Node =
  | { kind: "num"; value: number }
  | { kind: "ref"; name: string }
  | { kind: "unary"; op: "+" | "-"; operand: Node }
  | { kind: "binary"; op: BinaryOp; left: Node; right: Node };

function parse(tokens: Token[]): Node | null {
  let pos = 0;
  const peek = (): Token | undefined => tokens[pos];

  function parseExpr(): Node | null {
    let left = parseTerm();
    if (!left) return null;
    while (peek() && peek()!.type === "op" && (peek()!.value === "+" || peek()!.value === "-")) {
      const op = tokens[pos++]!.value as "+" | "-";
      const right = parseTerm();
      if (!right) return null;
      left = { kind: "binary", op, left, right };
    }
    return left;
  }

  function parseTerm(): Node | null {
    let left = parseFactor();
    if (!left) return null;
    while (
      peek() &&
      peek()!.type === "op" &&
      (peek()!.value === "*" || peek()!.value === "/" || peek()!.value === "%" || peek()!.value === "//")
    ) {
      const op = tokens[pos++]!.value as "*" | "/" | "%" | "//";
      const right = parseFactor();
      if (!right) return null;
      left = { kind: "binary", op, left, right };
    }
    return left;
  }

  function parseFactor(): Node | null {
    const t = peek();
    if (t && t.type === "op" && (t.value === "-" || t.value === "+")) {
      pos++;
      const operand = parseFactor();
      if (!operand) return null;
      return { kind: "unary", op: t.value, operand };
    }
    return parsePower();
  }

  // Exponentiation binds tighter than `* / % //` and is right-associative
  // (`2 ** 3 ** 2` === `2 ** (3 ** 2)`); its right operand is a factor so
  // `2 ** -3` parses. `^` is accepted as an alias and normalised to `**`.
  function parsePower(): Node | null {
    const base = parsePrimary();
    if (!base) return null;
    if (peek() && peek()!.type === "op" && (peek()!.value === "**" || peek()!.value === "^")) {
      pos++;
      const exponent = parseFactor();
      if (!exponent) return null;
      return { kind: "binary", op: "**", left: base, right: exponent };
    }
    return base;
  }

  function parsePrimary(): Node | null {
    const t = peek();
    if (!t) return null;
    if (t.type === "number") {
      pos++;
      return { kind: "num", value: Number(t.value) };
    }
    if (t.type === "ident") {
      pos++;
      return { kind: "ref", name: t.value };
    }
    if (t.type === "lparen") {
      pos++;
      const inner = parseExpr();
      if (!inner) return null;
      if (!peek() || peek()!.type !== "rparen") return null;
      pos++;
      return inner;
    }
    return null;
  }

  const root = parseExpr();
  if (!root) return null;
  if (pos !== tokens.length) return null;
  return root;
}

function parseFormula(input: string): Node | null {
  if (typeof input !== "string") return null;
  if (input.length > MAX_FORMULA_LENGTH) return null;
  const tokens = tokenize(input);
  if (!tokens || tokens.length === 0) return null;
  return parse(tokens);
}

/** Whether a formula string is syntactically valid. */
export function isValidFormulaSyntax(input: string): boolean {
  return parseFormula(input) !== null;
}

/** Distinct parameter-code identifiers referenced by a formula (first-seen order). */
export function extractRefs(input: string): string[] {
  if (typeof input !== "string" || input.length > MAX_FORMULA_LENGTH) return [];
  const tokens = tokenize(input);
  if (!tokens) return [];
  const seen = new Set<string>();
  for (const t of tokens) if (t.type === "ident") seen.add(t.value);
  return [...seen];
}

function evalNode(node: Node, values: Record<string, number | null | undefined>): FormulaEvalResult {
  switch (node.kind) {
    case "num":
      return { ok: true, value: node.value };
    case "ref": {
      if (!(node.name in values)) return { ok: false, error: "UNKNOWN_REF", ref: node.name };
      const v = values[node.name];
      if (v === null || v === undefined) return { ok: false, error: "MISSING_INPUT", ref: node.name };
      if (typeof v !== "number" || !Number.isFinite(v)) {
        return { ok: false, error: "NON_NUMERIC", ref: node.name };
      }
      return { ok: true, value: v };
    }
    case "unary": {
      const inner = evalNode(node.operand, values);
      if (!inner.ok) return inner;
      return { ok: true, value: node.op === "-" ? -inner.value : inner.value };
    }
    case "binary": {
      const left = evalNode(node.left, values);
      if (!left.ok) return left;
      const right = evalNode(node.right, values);
      if (!right.ok) return right;
      let out: number;
      switch (node.op) {
        case "+":
          out = left.value + right.value;
          break;
        case "-":
          out = left.value - right.value;
          break;
        case "*":
          out = left.value * right.value;
          break;
        case "/":
          if (right.value === 0) return { ok: false, error: "DIV_ZERO" };
          out = left.value / right.value;
          break;
        case "%":
          if (right.value === 0) return { ok: false, error: "DIV_ZERO" };
          out = left.value % right.value;
          break;
        case "//":
          if (right.value === 0) return { ok: false, error: "DIV_ZERO" };
          out = Math.floor(left.value / right.value);
          break;
        case "**":
          out = left.value ** right.value;
          break;
      }
      if (!Number.isFinite(out)) return { ok: false, error: "DIV_ZERO" };
      return { ok: true, value: out };
    }
  }
}

/**
 * Evaluate a formula against a map of parameter code → numeric value (or
 * null/undefined when blank). Never throws.
 */
export function evaluateFormula(
  input: string,
  values: Record<string, number | null | undefined>,
): FormulaEvalResult {
  const ast = parseFormula(input);
  if (!ast) return { ok: false, error: "INVALID_SYNTAX" };
  return evalNode(ast, values);
}

/** Format a computed value using the parameter's decimal places (clamped 0–6, default 2). */
export function formatCalculatedValue(value: number, decimalPlaces?: number | null): string {
  const dp = Math.min(6, Math.max(0, decimalPlaces ?? 2));
  return value.toFixed(dp);
}

/**
 * Topological evaluation order for a set of calculated parameters (dependencies
 * first). Only calculated codes appear in `order`. On a dependency cycle returns
 * `{ ok: false, cycle }`.
 */
export function buildEvaluationOrder(
  params: FormulaParam[],
): { ok: true; order: string[] } | { ok: false; cycle: string[] } {
  const calc = new Map<string, string[]>();
  for (const p of params) {
    if (!p.isCalculated || !p.formula) continue;
    calc.set(p.code, []);
  }
  for (const p of params) {
    if (!p.isCalculated || !p.formula) continue;
    const refs = extractRefs(p.formula).filter((r) => calc.has(r) && r !== p.code);
    calc.set(p.code, refs);
  }

  const order: string[] = [];
  const state = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];

  const visit = (code: string): string[] | null => {
    const s = state.get(code) ?? 0;
    if (s === 2) return null;
    if (s === 1) {
      const start = stack.indexOf(code);
      return stack.slice(start).concat(code);
    }
    state.set(code, 1);
    stack.push(code);
    for (const dep of calc.get(code) ?? []) {
      const cycle = visit(dep);
      if (cycle) return cycle;
    }
    stack.pop();
    state.set(code, 2);
    order.push(code);
    return null;
  };

  for (const code of calc.keys()) {
    const cycle = visit(code);
    if (cycle) return { ok: false, cycle };
  }
  return { ok: true, order };
}

/**
 * Validate one calculated parameter's formula against the full set of known
 * parameter codes: syntax, no self-reference, all references known, and no
 * dependency cycle introduced. Returns a human-readable error string, or null
 * when the formula is valid/empty.
 *
 * @param formula the formula being edited.
 * @param selfCode the code of the parameter that owns this formula.
 * @param allParams every parameter of the test (for reference + cycle checks).
 */
export function validateFormula(
  formula: string,
  selfCode: string,
  allParams: FormulaParam[],
): string | null {
  const trimmed = formula.trim();
  if (!trimmed) return null;
  if (!isValidFormulaSyntax(trimmed)) return "Invalid formula syntax.";
  const known = new Set(allParams.map((p) => p.code).filter(Boolean));
  for (const ref of extractRefs(trimmed)) {
    if (ref === selfCode) return "A parameter cannot reference itself.";
    if (!known.has(ref)) return `Unknown parameter "${ref}".`;
  }
  // Cycle check with this formula applied to the owning parameter.
  const withSelf = allParams.map((p) =>
    p.code === selfCode ? { ...p, isCalculated: true, formula: trimmed } : p,
  );
  const built = buildEvaluationOrder(withSelf);
  if (!built.ok) return `Circular dependency: ${built.cycle.join(" → ")}.`;
  return null;
}
