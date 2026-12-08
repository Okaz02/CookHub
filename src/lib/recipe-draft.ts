import { formatAmountText, parseQuantity } from "./units";

// The editor's lines. Keys stay stable while lines are typed, moved and removed.
// The amount is kept as typed, number and unit together ("200g"), and split only when saved.
export type IngredientDraft = { key: string; id: string | null; name: string; amount: string };
export type StepDraft = { key: string; id: string | null; body: string; image_url: string | null };

let draftKeySeed = 0;
export function nextDraftKey() {
  draftKeySeed += 1;
  return `draft-${draftKeySeed}`;
}

export const createEmptyIngredientDraft = (): IngredientDraft => ({ key: nextDraftKey(), id: null, name: "", amount: "" });
export const createEmptyStepDraft = (): StepDraft => ({ key: nextDraftKey(), id: null, body: "", image_url: null });

// A saved amount as the editor shows it: { 200, "g" } → "200g".
export function savedAmountAsText(savedIngredient: { amount: number | string | null; unit: string | null | undefined }): string {
  return formatAmountText({ amount: parseQuantity(savedIngredient.amount), unit: savedIngredient.unit || null });
}

export function updateLine<T extends { key: string }>(lines: T[], key: string, changes: Partial<T>): T[] {
  return lines.map((line) => (line.key === key ? { ...line, ...changes } : line));
}

// Removing the last line leaves an empty one, so there is always a line to type in.
export function removeLine<T extends { key: string }>(lines: T[], key: string, createEmptyLine: () => T): T[] {
  return lines.length > 1 ? lines.filter((line) => line.key !== key) : [createEmptyLine()];
}
