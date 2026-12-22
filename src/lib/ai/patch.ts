import type { PatchBlock, PatchResult } from "./types";

const SEARCH_REPLACE_REGEX =
  /<<<<<<<\s*SEARCH\r?\n([\s\S]*?)\r?\n=======\r?\n([\s\S]*?)\r?\n>>>>>>>\s*REPLACE/g;

/**
 * Parses search/replace patch blocks emitted by the diff-only edit stage.
 */
export function parseSearchReplaceBlocks(raw: string): PatchBlock[] {
  const blocks: PatchBlock[] = [];
  let match: RegExpExecArray | null;

  SEARCH_REPLACE_REGEX.lastIndex = 0;
  while ((match = SEARCH_REPLACE_REGEX.exec(raw)) !== null) {
    blocks.push({
      search: match[1],
      replace: match[2],
    });
  }

  // Fallback for empty REPLACE sections (deletions)
  if (blocks.length === 0) {
    const deleteRegex =
      /<<<<<<<\s*SEARCH\r?\n([\s\S]*?)\r?\n=======\r?\n>>>>>>>\s*REPLACE/g;
    while ((match = deleteRegex.exec(raw)) !== null) {
      blocks.push({
        search: match[1],
        replace: "",
      });
    }
  }

  return blocks;
}

/**
 * Normalizes line endings to LF for deterministic matching.
 */
function toLf(input: string): string {
  return input.replace(/\r\n/g, "\n");
}

/**
 * Fallback matcher: matches a block of lines ignoring trailing/leading horizontal
 * whitespace differences on each line, returning the exact substring index range.
 */
function findTrimmedLineBlockRange(
  haystack: string,
  needle: string
): { start: number; end: number } | null {
  const hayLines = haystack.split("\n");
  const needleLines = needle.split("\n").map((l) => l.trim());

  if (needleLines.length === 0 || needleLines.every((l) => l.length === 0)) {
    return null;
  }

  for (let i = 0; i <= hayLines.length - needleLines.length; i++) {
    let matched = true;
    for (let j = 0; j < needleLines.length; j++) {
      if (hayLines[i + j].trim() !== needleLines[j]) {
        matched = false;
        break;
      }
    }
    if (matched) {
      const start = hayLines
        .slice(0, i)
        .reduce((acc, line) => acc + line.length + 1, 0);
      const end = hayLines
        .slice(0, i + needleLines.length)
        .reduce((acc, line) => acc + line.length + 1, 0) - 1;
      return { start, end: Math.max(start, end) };
    }
  }

  return null;
}

/**
 * Deterministically applies search/replace patch blocks to existing code.
 * Never silently corrupts code: if any hunk fails to match, returns applied: false.
 */
export function applyPatchBlocks(
  currentCode: string,
  rawPatchOutput: string
): PatchResult {
  const blocks = parseSearchReplaceBlocks(rawPatchOutput);
  if (blocks.length === 0) {
    return {
      applied: false,
      patchedCode: null,
      blocks: [],
      failedHunks: ["No valid SEARCH/REPLACE patch blocks found in model output."],
    };
  }

  let working = toLf(currentCode);
  const failedHunks: string[] = [];

  for (let idx = 0; idx < blocks.length; idx++) {
    const block = blocks[idx];
    const search = toLf(block.search);
    const replace = toLf(block.replace);

    if (!search.length) {
      failedHunks.push(`Hunk #${idx + 1}: SEARCH block is empty.`);
      continue;
    }

    const exactIdx = working.indexOf(search);
    if (exactIdx !== -1) {
      working =
        working.slice(0, exactIdx) +
        replace +
        working.slice(exactIdx + search.length);
      continue;
    }

    const approx = findTrimmedLineBlockRange(working, search);
    if (approx) {
      working =
        working.slice(0, approx.start) + replace + working.slice(approx.end);
      continue;
    }

    const preview = search.split("\n")[0]?.slice(0, 80) ?? "";
    failedHunks.push(`Hunk #${idx + 1} did not match existing code (starts with: "${preview}").`);
  }

  if (failedHunks.length > 0) {
    return {
      applied: false,
      patchedCode: null,
      blocks,
      failedHunks,
    };
  }

  return {
    applied: true,
    patchedCode: working,
    blocks,
    failedHunks: [],
  };
}
