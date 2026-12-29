/** 1-based, inclusive line range. */
export interface LineRange {
  start: number;
  end: number;
}

/** Structural subset of vscode.Selection (0-based positions). */
export interface SelectionLike {
  start: { line: number; character: number };
  end: { line: number; character: number };
}

export function toLineRange({ start, end }: SelectionLike): LineRange {
  // Selecting whole lines leaves the cursor at column 0 of the next line, which is not selected.
  const endsBeforeLine = end.line > start.line && end.character === 0;
  return { start: start.line + 1, end: end.line + (endsBeforeLine ? 0 : 1) };
}
