// The editor's lines. Keys stay stable while lines are typed, moved and removed.
export type IngredientDraft = { key: string; id: string | null; name: string; amount: string; unit: string };
export type StepDraft = { key: string; id: string | null; body: string; image_url: string | null };

let draftKeySeed = 0;
export function nextKey() {
  draftKeySeed += 1;
  return `draft-${draftKeySeed}`;
}

export const emptyIngredient = (): IngredientDraft => ({ key: nextKey(), id: null, name: "", amount: "", unit: "" });
export const emptyStep = (): StepDraft => ({ key: nextKey(), id: null, body: "", image_url: null });

export const sameIngredient = (a: IngredientDraft, b: IngredientDraft) =>
  a.name.trim() === b.name.trim() && a.amount.trim() === b.amount.trim() && a.unit === b.unit;
export const sameStep = (a: StepDraft, b: StepDraft) => a.body.trim() === b.body.trim() && a.image_url === b.image_url;

export function updateLine<T extends { key: string }>(list: T[], key: string, patch: Partial<T>): T[] {
  return list.map((item) => (item.key === key ? { ...item, ...patch } : item));
}

// Removing the last line leaves an empty one, so there is always a line to type in.
export function removeLine<T extends { key: string }>(list: T[], key: string, empty: () => T): T[] {
  return list.length > 1 ? list.filter((item) => item.key !== key) : [empty()];
}
