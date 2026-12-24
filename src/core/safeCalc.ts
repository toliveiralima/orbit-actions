/**
 * Safe deterministic calculator (recursive-descent parser, ZERO eval / Function),
 * unit converter, text transformations, and lightweight developer utilities.
 */

export interface CalcResult {
  ok: true;
  expression: string;
  value: number;
  formatted: string;
}

export interface CalcError {
  ok: false;
  error: string;
}

type Token =
  | { type: "number"; value: number }
  | { type: "op"; value: "+" | "-" | "*" | "/" | "%" | "^" }
  | { type: "lparen" }
  | { type: "rparen" };

function tokenizeMath(input: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  const s = input.replace(/,/g, ".").replace(/×/g, "*").replace(/÷/g, "/").trim();
  if (!s || s.length > 120) return null;

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      let dotCount = 0;
      while (i < s.length && /[0-9.]/.test(s[i])) {
        if (s[i] === ".") dotCount += 1;
        if (dotCount > 1) return null;
        numStr += s[i];
        i += 1;
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) return null;
      tokens.push({ type: "number", value });
      continue;
    }
    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "%" || ch === "^") {
      tokens.push({ type: "op", value: ch });
      i += 1;
      continue;
    }
    if (ch === "(") {
      tokens.push({ type: "lparen" });
      i += 1;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "rparen" });
      i += 1;
      continue;
    }
    return null;
  }

  return tokens.length > 0 ? tokens : null;
}

/**
 * Evaluates a mathematical expression safely without `eval` or `Function`.
 * Supports +, -, *, /, %, ^, parentheses, unary +/-, and "X% de Y" / "X% of Y".
 */
export function evaluateSafeMath(rawInput: string): CalcResult | CalcError {
  const cleaned = rawInput.trim().replace(/^=\s*/, "");
  if (!cleaned) return { ok: false, error: "Expressão vazia." };

  // Support natural percentage syntax: "15% de 200" or "15% of 200"
  const pctMatch = cleaned.match(/^(-?\d+(?:[.,]\d+)?)\s*%\s*(?:de|of)\s*(-?\d+(?:[.,]\d+)?)$/i);
  if (pctMatch) {
    const pct = Number(pctMatch[1].replace(",", "."));
    const base = Number(pctMatch[2].replace(",", "."));
    const value = (pct / 100) * base;
    if (!Number.isFinite(value)) return { ok: false, error: "Resultado fora do intervalo." };
    return {
      ok: true,
      expression: cleaned,
      value,
      formatted: formatNumber(value),
    };
  }

  const tokens = tokenizeMath(cleaned);
  if (!tokens) return { ok: false, error: "Expressão matemática inválida." };

  // Require at least one operator or parenthesis when auto-detecting math
  let pos = 0;

  function peek(): Token | undefined {
    return tokens![pos];
  }

  function consume(): Token {
    return tokens![pos++];
  }

  function parseExpression(): number {
    let left = parseTerm();
    while (true) {
      const t = peek();
      if (t?.type === "op" && (t.value === "+" || t.value === "-")) {
        consume();
        const right = parseTerm();
        left = t.value === "+" ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (true) {
      const t = peek();
      if (t?.type === "op" && (t.value === "*" || t.value === "/" || t.value === "%")) {
        consume();
        const right = parsePower();
        if (t.value === "*") left *= right;
        else if (t.value === "/") {
          if (right === 0) throw new Error("Divisão por zero.");
          left /= right;
        } else {
          if (right === 0) throw new Error("Módulo por zero.");
          left %= right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parsePower(): number {
    let base = parseUnary();
    const t = peek();
    if (t?.type === "op" && t.value === "^") {
      consume();
      const exp = parsePower();
      if (Math.abs(exp) > 1000) throw new Error("Expoente muito grande.");
      base = Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    const t = peek();
    if (t?.type === "op" && (t.value === "+" || t.value === "-")) {
      consume();
      const val = parseUnary();
      return t.value === "-" ? -val : val;
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const t = peek();
    if (!t) throw new Error("Expressão incompleta.");
    let value: number;
    if (t.type === "number") {
      consume();
      value = t.value;
    } else if (t.type === "lparen") {
      consume();
      value = parseExpression();
      const closing = peek();
      if (closing?.type !== "rparen") {
        throw new Error("Parêntese não fechado.");
      }
      consume();
    } else {
      throw new Error("Token inesperado.");
    }
    const next = peek();
    const afterNext = tokens![pos + 1];
    if (
      next?.type === "op" &&
      next.value === "%" &&
      afterNext?.type !== "number" &&
      afterNext?.type !== "lparen"
    ) {
      consume();
      value /= 100;
    }
    return value;
  }

  try {
    const value = parseExpression();
    if (pos !== tokens.length || !Number.isFinite(value)) {
      return { ok: false, error: "Expressão matemática inválida." };
    }
    return {
      ok: true,
      expression: cleaned,
      value,
      formatted: formatNumber(value),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Erro de cálculo.",
    };
  }
}

export function formatNumber(n: number): string {
  if (Number.isInteger(n)) return n.toString();
  return Number(n.toFixed(6)).toString();
}

export interface UnitConversionResult {
  inputValue: number;
  fromUnit: string;
  toUnit: string;
  outputValue: number;
  formatted: string;
  category: "length" | "weight" | "temperature" | "data" | "css";
}

const LENGTH_TO_METERS: Record<string, number> = {
  mm: 0.001,
  cm: 0.01,
  m: 1,
  km: 1000,
  in: 0.0254,
  ft: 0.3048,
  mi: 1609.344,
};

const WEIGHT_TO_GRAMS: Record<string, number> = {
  mg: 0.001,
  g: 1,
  kg: 1000,
  lb: 453.59237,
  oz: 28.349523125,
};

const DATA_TO_BYTES: Record<string, number> = {
  b: 1,
  kb: 1024,
  mb: 1024 ** 2,
  gb: 1024 ** 3,
  tb: 1024 ** 4,
};

const CSS_TO_PX: Record<string, number> = {
  px: 1,
  rem: 16,
  em: 16,
  pt: 1.3333333333,
};

/**
 * Parses natural unit conversions like "10 km em mi", "25 c to f", "512 mb em gb", "32 px em rem".
 */
export function evaluateUnitConversion(raw: string): UnitConversionResult | null {
  const match = raw
    .trim()
    .toLowerCase()
    .match(/^(-?\d+(?:[.,]\d+)?)\s*([a-z°]+)\s+(?:em|para|to|in)\s+([a-z°]+)$/);
  if (!match) return null;

  const val = Number(match[1].replace(",", "."));
  if (!Number.isFinite(val)) return null;
  const from = match[2].replace("°", "");
  const to = match[3].replace("°", "");

  if (from in LENGTH_TO_METERS && to in LENGTH_TO_METERS) {
    const out = (val * LENGTH_TO_METERS[from]) / LENGTH_TO_METERS[to];
    return {
      inputValue: val,
      fromUnit: from,
      toUnit: to,
      outputValue: out,
      formatted: `${formatNumber(out)} ${to}`,
      category: "length",
    };
  }

  if (from in WEIGHT_TO_GRAMS && to in WEIGHT_TO_GRAMS) {
    const out = (val * WEIGHT_TO_GRAMS[from]) / WEIGHT_TO_GRAMS[to];
    return {
      inputValue: val,
      fromUnit: from,
      toUnit: to,
      outputValue: out,
      formatted: `${formatNumber(out)} ${to}`,
      category: "weight",
    };
  }

  if (from in DATA_TO_BYTES && to in DATA_TO_BYTES) {
    const out = (val * DATA_TO_BYTES[from]) / DATA_TO_BYTES[to];
    return {
      inputValue: val,
      fromUnit: from,
      toUnit: to,
      outputValue: out,
      formatted: `${formatNumber(out)} ${to.toUpperCase()}`,
      category: "data",
    };
  }

  if (from in CSS_TO_PX && to in CSS_TO_PX) {
    const out = (val * CSS_TO_PX[from]) / CSS_TO_PX[to];
    return {
      inputValue: val,
      fromUnit: from,
      toUnit: to,
      outputValue: out,
      formatted: `${formatNumber(out)} ${to}`,
      category: "css",
    };
  }

  const tempUnits = new Set(["c", "f", "k"]);
  if (tempUnits.has(from) && tempUnits.has(to)) {
    let celsius = val;
    if (from === "f") celsius = ((val - 32) * 5) / 9;
    else if (from === "k") celsius = val - 273.15;

    let out = celsius;
    if (to === "f") out = (celsius * 9) / 5 + 32;
    else if (to === "k") out = celsius + 273.15;

    return {
      inputValue: val,
      fromUnit: from.toUpperCase(),
      toUnit: to.toUpperCase(),
      outputValue: out,
      formatted: `${formatNumber(out)} °${to.toUpperCase()}`,
      category: "temperature",
    };
  }

  return null;
}

export type TextTransformKind =
  | "uppercase"
  | "lowercase"
  | "title-case"
  | "remove-extra-spaces"
  | "remove-empty-lines"
  | "dedupe-lines"
  | "sort-lines"
  | "insert-datetime";

export function applyTextTransform(text: string, kind: TextTransformKind): string {
  switch (kind) {
    case "uppercase":
      return text.toUpperCase();
    case "lowercase":
      return text.toLowerCase();
    case "title-case":
      return text.replace(
        /\S+/g,
        (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
      );
    case "remove-extra-spaces":
      return text
        .split("\n")
        .map((line) => line.replace(/[ \t]{2,}/g, " ").trim())
        .join("\n");
    case "remove-empty-lines":
      return text
        .split(/\r?\n/)
        .filter((line) => line.trim().length > 0)
        .join("\n");
    case "dedupe-lines": {
      const seen = new Set<string>();
      return text
        .split(/\r?\n/)
        .filter((line) => {
          if (seen.has(line)) return false;
          seen.add(line);
          return true;
        })
        .join("\n");
    }
    case "sort-lines":
      return text
        .split(/\r?\n/)
        .sort((a, b) => a.localeCompare(b, "pt-BR"))
        .join("\n");
    case "insert-datetime": {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
      return text ? `${text}\n${stamp}` : stamp;
    }
  }
}

export function countTextStats(text: string): {
  chars: number;
  words: number;
  lines: number;
  estimatedTokens: number;
} {
  const chars = text.length;
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const lines = text.length === 0 ? 0 : text.split(/\r?\n/).length;
  // Conservative local estimate (~4 chars per token for mixed PT/EN text)
  const estimatedTokens = trimmed ? Math.max(1, Math.ceil(chars / 4)) : 0;
  return { chars, words, lines, estimatedTokens };
}

export function formatJsonTool(raw: string): { ok: true; output: string } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw);
    return { ok: true, output: JSON.stringify(parsed, null, 2) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "JSON inválido.",
    };
  }
}

export function generateUuidV4(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  throw new Error("Cryptographically secure random source (crypto) is unavailable.");
}

export function hexToRgb(hex: string): { r: number; g: number; b: number; rgbString: string } | null {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return { r, g, b, rgbString: `rgb(${r}, ${g}, ${b})` };
}

export interface DiffLine {
  type: "same" | "added" | "removed";
  text: string;
}

export function diffTextLines(left: string, right: string): DiffLine[] {
  const a = left.split(/\r?\n/);
  const b = right.split(/\r?\n/);
  const result: DiffLine[] = [];
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i += 1) {
    const la = a[i];
    const lb = b[i];
    if (la === lb && la !== undefined) {
      result.push({ type: "same", text: la });
    } else {
      if (la !== undefined) result.push({ type: "removed", text: la });
      if (lb !== undefined) result.push({ type: "added", text: lb });
    }
  }
  return result;
}
