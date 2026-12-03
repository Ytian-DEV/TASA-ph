/**
 * Safe recursive-descent scientific math expression evaluator.
 * Supports: +, -, *, /, ^, %, parentheses, unary +/-, pi, e,
 * sqrt, sin, cos, tan, log (base 10), ln, abs.
 * Zero eval() or Function() usage.
 */

export type AngleUnit = "DEG" | "RAD";

type Token =
  | { type: "number"; value: number }
  | { type: "ident"; value: string }
  | { type: "op"; value: "+" | "-" | "*" | "/" | "^" | "%" }
  | { type: "lparen" }
  | { type: "rparen" };

function tokenize(raw: string): Token[] {
  const input = raw
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/π/g, "pi")
    .trim();

  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      let dotCount = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === ".") {
          dotCount += 1;
          if (dotCount > 1) {
            throw new Error("Invalid decimal number");
          }
        }
        numStr += input[i];
        i += 1;
      }

      // Scientific notation e.g. 1.5e-3
      if (
        i < input.length &&
        (input[i] === "e" || input[i] === "E") &&
        (i + 1 < input.length && (/[0-9]/.test(input[i + 1]) || ((input[i + 1] === "+" || input[i + 1] === "-") && /[0-9]/.test(input[i + 2] ?? ""))))
      ) {
        numStr += input[i];
        i += 1;
        if (input[i] === "+" || input[i] === "-") {
          numStr += input[i];
          i += 1;
        }
        while (i < input.length && /[0-9]/.test(input[i])) {
          numStr += input[i];
          i += 1;
        }
      }

      const value = Number(numStr);
      if (!Number.isFinite(value)) {
        throw new Error("Invalid numeric literal");
      }
      tokens.push({ type: "number", value });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let ident = "";
      while (i < input.length && /[a-zA-Z]/.test(input[i])) {
        ident += input[i].toLowerCase();
        i += 1;
      }
      tokens.push({ type: "ident", value: ident });
      continue;
    }

    if (
      ch === "+" ||
      ch === "-" ||
      ch === "*" ||
      ch === "/" ||
      ch === "^" ||
      ch === "%"
    ) {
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

    throw new Error(`Unsupported character: ${ch}`);
  }

  return tokens;
}

export function evaluateMathExpression(
  expression: string,
  angleUnit: AngleUnit = "DEG"
): number {
  const tokens = tokenize(expression);
  if (tokens.length === 0) {
    throw new Error("Empty expression");
  }

  let cursor = 0;

  function peek(): Token | undefined {
    return tokens[cursor];
  }

  function consume(): Token {
    const t = tokens[cursor];
    cursor += 1;
    return t;
  }

  function toRadians(val: number): number {
    return angleUnit === "DEG" ? (val * Math.PI) / 180 : val;
  }

  function parseExpression(): number {
    let left = parseTerm();
    while (true) {
      const next = peek();
      if (next?.type === "op" && (next.value === "+" || next.value === "-")) {
        consume();
        const right = parseTerm();
        left = next.value === "+" ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (true) {
      const next = peek();
      if (next?.type === "op" && (next.value === "*" || next.value === "/")) {
        consume();
        const right = parsePower();
        if (next.value === "/") {
          if (right === 0) {
            throw new Error("Division by zero");
          }
          left /= right;
        } else {
          left *= right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    const next = peek();
    if (next?.type === "op" && next.value === "^") {
      consume();
      const exponent = parsePower(); // right-associative
      return Math.pow(base, exponent);
    }
    return base;
  }

  function parseUnary(): number {
    const next = peek();
    if (next?.type === "op" && (next.value === "+" || next.value === "-")) {
      consume();
      const value = parseUnary();
      return next.value === "-" ? -value : value;
    }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let value = parsePrimary();
    while (true) {
      const next = peek();
      if (next?.type === "op" && next.value === "%") {
        consume();
        value /= 100;
      } else {
        break;
      }
    }
    return value;
  }

  function parsePrimary(): number {
    const token = peek();
    if (!token) {
      throw new Error("Unexpected end of expression");
    }

    if (token.type === "number") {
      consume();
      return token.value;
    }

    if (token.type === "lparen") {
      consume();
      const value = parseExpression();
      const closing = peek();
      if (closing?.type !== "rparen") {
        throw new Error("Missing closing parenthesis");
      }
      consume();
      return value;
    }

    if (token.type === "ident") {
      consume();
      if (token.value === "pi") return Math.PI;
      if (token.value === "e") return Math.E;

      const next = peek();
      if (next?.type !== "lparen") {
        throw new Error(`Expected '(' after function ${token.value}`);
      }
      consume();
      const arg = parseExpression();
      const closing = peek();
      if (closing?.type !== "rparen") {
        throw new Error(`Missing ')' after ${token.value}(...)`);
      }
      consume();

      switch (token.value) {
        case "sqrt":
          if (arg < 0) throw new Error("Square root of negative number");
          return Math.sqrt(arg);
        case "sin":
          return Math.sin(toRadians(arg));
        case "cos":
          return Math.cos(toRadians(arg));
        case "tan": {
          const rad = toRadians(arg);
          if (Math.abs(Math.cos(rad)) < 1e-12) {
            throw new Error("Tangent undefined");
          }
          return Math.tan(rad);
        }
        case "log":
          if (arg <= 0) throw new Error("Logarithm domain error");
          return Math.log10(arg);
        case "ln":
          if (arg <= 0) throw new Error("Natural log domain error");
          return Math.log(arg);
        case "abs":
          return Math.abs(arg);
        default:
          throw new Error(`Unknown function: ${token.value}`);
      }
    }

    throw new Error("Unexpected token in expression");
  }

  const result = parseExpression();
  if (cursor < tokens.length) {
    throw new Error("Unexpected trailing input");
  }
  if (!Number.isFinite(result)) {
    throw new Error("Result is out of range");
  }

  return Number(result.toPrecision(12));
}
