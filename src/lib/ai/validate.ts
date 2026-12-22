import ts from "typescript";
import type { ValidationResult } from "./types";

const UNSAFE_PATTERNS: Array<{ pattern: RegExp; message: string }> = [
  { pattern: /<\s*script\b/i, message: "Disallowed <script> tag in generated TSX." },
  { pattern: /\beval\s*\(/, message: "Disallowed eval() call in generated TSX." },
  { pattern: /\bnew\s+Function\s*\(/, message: "Disallowed new Function() call in generated TSX." },
  {
    pattern: /dangerouslySetInnerHTML/,
    message: "Disallowed dangerouslySetInnerHTML usage in generated TSX.",
  },
];

/**
 * Strips surrounding markdown code fences returned by a model, even if
 * a short preamble or trailing note accompanies the fenced block.
 */
export function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const exact = trimmed.match(/^```(?:tsx|ts|jsx|js|typescript|react)?\s*\r?\n([\s\S]*?)\r?\n```$/i);
  if (exact) {
    return exact[1].trim();
  }
  const matches = [...trimmed.matchAll(/```(?:tsx|ts|jsx|js|typescript|react)?\s*\r?\n([\s\S]*?)\r?\n```/gi)];
  if (matches.length > 0) {
    matches.sort((a, b) => b[1].length - a[1].length);
    return matches[0][1].trim();
  }
  return trimmed;
}

/**
 * Deterministic Stage 3 validation using TypeScript's transpileModule diagnostics
 * without executing any generated code.
 */
export function validateGeneratedTsx(rawCode: string): ValidationResult {
  const errors: string[] = [];
  const code = stripCodeFences(rawCode);

  if (!code || code.length < 20) {
    return { passed: false, errors: ["Generated code is empty or too short."] };
  }

  for (const rule of UNSAFE_PATTERNS) {
    if (rule.pattern.test(code)) {
      errors.push(rule.message);
    }
  }

  // Must contain a JSX element or React component export
  if (!/export\s+(default\s+)?(function|const|class)\b/.test(code)) {
    errors.push("Missing component export (expected `export default function GeneratedScreen()`).");
  }

  if (!/<[A-Za-z][A-Za-z0-9.]*/.test(code)) {
    errors.push("No JSX elements detected in generated component.");
  }

  const transpiled = ts.transpileModule(code, {
    fileName: "GeneratedScreen.tsx",
    reportDiagnostics: true,
    compilerOptions: {
      jsx: ts.JsxEmit.Preserve,
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      strict: false,
      noEmit: true,
    },
  });

  if (transpiled.diagnostics && transpiled.diagnostics.length > 0) {
    for (const diag of transpiled.diagnostics) {
      if (diag.category !== ts.DiagnosticCategory.Error) continue;
      const msg = ts.flattenDiagnosticMessageText(diag.messageText, " ");
      if (diag.file && typeof diag.start === "number") {
        const { line, character } = diag.file.getLineAndCharacterOfPosition(diag.start);
        errors.push(`TS${diag.code} (L${line + 1}:${character + 1}): ${msg}`);
      } else {
        errors.push(`TS${diag.code}: ${msg}`);
      }
      if (errors.length >= 12) break;
    }
  }

  return {
    passed: errors.length === 0,
    errors,
  };
}
