import { formatAmountText, parseQuantity } from "./units";

// The editor's lines. Keys stay stable while lines are typed, moved and removed.
// The amount is kept as typed, number and unit together ("200g"), and split only when saved.
export type IngredientDraft = { key: string; id: string | null; name: string; amount: string };
export type StepDraft = { key: string; id: string | null; body: string; image_url: string | null };

let draftKeySeed = 0;
export function nextKey() {
  draftKeySeed += 1;
  return `draft-${draftKeySeed}`;
}

export const emptyIngredient = (): IngredientDraft => ({ key: nextKey(), id: null, name: "", amount: "" });
export const emptyStep = (): StepDraft => ({ key: nextKey(), id: null, body: "", image_url: null });

// A saved amount as the editor shows it: { 200, "g" } → "200g".
export function amountText(item: { amount: number | string | null; unit: string | null | undefined }): string {
  return formatAmountText({ amount: parseQuantity(item.amount), unit: item.unit || null });
}

export function updateLine<T extends { key: string }>(list: T[], key: string, patch: Partial<T>): T[] {
  return list.map((item) => (item.key === key ? { ...item, ...patch } : item));
}

// Removing the last line leaves an empty one, so there is always a line to type in.
export function removeLine<T extends { key: string }>(list: T[], key: string, empty: () => T): T[] {
  return list.length > 1 ? list.filter((item) => item.key !== key) : [empty()];
}
