import { parseAmountText } from "./units";

// On-device read-through of a draft: points at lines a cook may trip over. It never blocks saving;
// the author decides what to fix.

// The amount as typed, number and unit together ("200g").
export type CheckIngredient = { name: string; amount: string };
export type CheckStep = { body: string };
export type CheckDraft = { servings: string; ingredients: CheckIngredient[]; steps: CheckStep[] };

export type CheckKind = "unused" | "vague" | "duplicate" | "heatCue" | "servings";

export type CheckIssue = {
  kind: CheckKind;
  /** Index into the draft's ingredients or steps; null for the whole recipe. */
  target: { list: "ingredients" | "steps"; index: number } | null;
  message: string;
};

const WORD_UNITS = new Set(["少々", "適量", "適宜"]);

// "玉ねぎ（中）" and "豚肉 (こま切れ)" are written as "玉ねぎ" / "豚肉" in the steps.
function baseName(name: string): string {
  return name
    .normalize("NFKC")
    .replace(/\(.*?\)|【.*?】|\[.*?\]/g, "")
    .trim();
}

function toHiragana(text: string): string {
  return text.replace(/[ァ-ヶ]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60));
}

// Kana is folded so "ニンジン" in the list matches "にんじん" in a step.
function mentions(stepText: string, name: string): boolean {
  const key = toHiragana(baseName(name));
  return key !== "" && stepText.includes(key);
}

// Steps that put food over heat and so need a time, a heat level or a sign of doneness.
const HEATING = /焼|炒め|煮|茹で|ゆで|揚げ|蒸|加熱|レンジ|オーブン|炊|ソテー|グリル|トースター/;
const HEAT_CUE = new RegExp(
  [
    String.raw`\d+\s*(?:分|秒|時間)`,
    "弱火|中火|強火|とろ火|弱めの中火|強めの中火",
    String.raw`\d+\s*(?:W|ワット|℃|度)`,
    "まで|色が|色に|透き通|透明に|火が通|沸騰|沸い|煮立|ふつふつ|ぐつぐつ|柔らか|やわらか|とろみ|こんがり|きつね色|焼き色|ふっくら|しんなり|半熟",
  ].join("|")
);

export function checkRecipe(draft: CheckDraft): CheckIssue[] {
  const issues: CheckIssue[] = [];
  const steps = draft.steps.map((step) => step.body.trim()).filter(Boolean);
  const allSteps = toHiragana(steps.join("\n").normalize("NFKC"));
  const seen = new Map<string, number>();

  if (!draft.servings.trim()) {
    issues.push({ kind: "servings", target: null, message: "何人分かが書かれていません。" });
  }

  draft.ingredients.forEach((item, index) => {
    const name = item.name.trim();
    if (!name) return;
    const target = { list: "ingredients" as const, index };
    const key = toHiragana(baseName(name));

    if (seen.has(key)) {
      issues.push({ kind: "duplicate", target, message: `「${name}」が材料に2回あります。` });
    } else {
      seen.set(key, index);
    }
    if (steps.length > 0 && !mentions(allSteps, name)) {
      issues.push({ kind: "unused", target, message: `「${name}」が作り方に出てきません。` });
    }
    const amount = parseAmountText(item.amount);
    if (amount.unit && WORD_UNITS.has(amount.unit)) {
      issues.push({ kind: "vague", target, message: `「${name}」が「${amount.unit}」です。目安の量を添えると迷いません。` });
    } else if (amount.amount === null && !amount.unit) {
      issues.push({ kind: "vague", target, message: `「${name}」の分量がありません。` });
    }
  });

  draft.steps.forEach((step, index) => {
    const body = step.body.normalize("NFKC").trim();
    if (body && HEATING.test(body) && !HEAT_CUE.test(body)) {
      issues.push({
        kind: "heatCue",
        target: { list: "steps", index },
        message: `手順${index + 1}に、時間・火加減・できあがりの目安（「透き通るまで」など）がありません。`,
      });
    }
  });

  return issues;
}

export function issuesFor(issues: CheckIssue[], list: "ingredients" | "steps", index: number): CheckIssue[] {
  return issues.filter((issue) => issue.target?.list === list && issue.target.index === index);
}

type Line = { id: string | null };

// Lines added, removed or edited since the loaded version. A trial that changes more than one
// thing cannot tell which change made the difference.
export function countChangedLines<T extends Line>(before: T[], after: T[], same: (a: T, b: T) => boolean): number {
  const beforeById = new Map(before.filter((line) => line.id).map((line) => [line.id, line]));
  let changed = 0;
  after.forEach((line) => {
    const old = line.id ? beforeById.get(line.id) : undefined;
    if (!old || !same(old, line)) changed += 1;
    if (old) beforeById.delete(line.id);
  });
  return changed + beforeById.size;
}
