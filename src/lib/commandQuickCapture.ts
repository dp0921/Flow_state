export type QuickCaptureAction =
  | { type: "WATER"; glasses: number }
  | { type: "EXPENSE"; amount: number; description: string }
  | { type: "READ"; amount: number; bookTitle: string };

/**
 * Parse `>` prefix quick-capture commands in the global Command Palette (⌘K).
 */
export function parseQuickCapture(input: string): QuickCaptureAction | null {
  const trimmed = input.trim();
  if (!trimmed.startsWith(">")) return null;
  const cmd = trimmed.slice(1).trim();

  const waterMatch = cmd.match(/^drank\s+(\d+)\s+glass(?:es)?$/i);
  if (waterMatch) {
    return { type: "WATER", glasses: Number(waterMatch[1]) };
  }

  const expenseMatch = cmd.match(/^spent\s+(\d+(?:\.\d{1,2})?)\s+(.+)$/i);
  if (expenseMatch) {
    return {
      type: "EXPENSE",
      amount: Number(expenseMatch[1]),
      description: expenseMatch[2].trim(),
    };
  }

  const readMatch = cmd.match(/^read\s+(\d+)\s+(.+)$/i);
  if (readMatch) {
    return {
      type: "READ",
      amount: Number(readMatch[1]),
      bookTitle: readMatch[2].trim(),
    };
  }

  return null;
}
