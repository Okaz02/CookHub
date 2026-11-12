import type { FamilyNode, Ingredient, RecipeContent, Variant, Visibility } from "./api-recipe";

export type FamilyTreeRow = {
  node: FamilyNode;
  depth: number;
  childCount: number;
};

export const VISIBILITY_LABEL: Record<Visibility, string> = {
  public: "公開",
  private: "非公開",
};

export const VARIANT_LABEL: Record<Variant, string> = {
  original: "オリジナル",
  arrange: "アレンジ",
  port: "人数・器具違い",
};

export const HEAT_PRESETS = ["IH", "ガス", "電子レンジ", "オーブン", "火を使わない"];

export const TOOL_PRESETS = ["フライパン", "鍋", "炊飯器", "トースター", "ミキサー", "蒸し器", "圧力鍋", "ホットプレート"];

export function feedHeadline(event: { kind: string; actor: { username: string }; recipe: { title: string } }): string {
  const who = `${event.actor.username}さん`;
  const title = `「${event.recipe.title}」`;
  switch (event.kind) {
    case "create":
      return `${who}が${title}を作りました`;
    case "arrange":
      return `${who}がアレンジ${title}を作りました`;
    case "merge":
      return `${who}が${title}に提案を取り込みました`;
    case "restore":
      return `${who}が${title}を以前の作り方に戻しました`;
    default:
      return `${who}が${title}を更新しました`;
  }
}

export const SERVING_MAX = 99;

export function clampServings(n: number): number {
  return Math.min(SERVING_MAX, Math.max(1, Math.round(n)));
}

// Measuring units read before the number in Japanese ("大さじ2"), others after ("2 個").
const LEADING_UNITS = ["大さじ", "小さじ", "カップ"];

export function formatIngredientAmount(ingredient: Pick<Ingredient, "amount" | "unit">): string {
  const amount = ingredient.amount === null || ingredient.amount === undefined || ingredient.amount === "" ? "" : String(ingredient.amount);
  const unit = ingredient.unit ?? "";
  if (unit && LEADING_UNITS.includes(unit)) return `${unit}${amount}`;
  return [amount, unit].filter(Boolean).join(" ");
}

export function formatSetup(recipe: { servings: number | null; heat_sources: string[]; tools: string[] }): string {
  return [recipe.servings ? `${recipe.servings}人分` : null, ...recipe.heat_sources, ...recipe.tools]
    .filter(Boolean)
    .join(" ・ ");
}

// Plain text laid out like a typical recipe posting form, for pasting into other sites.
export function formatRecipeForSharing(
  recipe: Pick<RecipeContent, "title" | "description" | "servings" | "heat_sources" | "tools" | "ingredients" | "steps">,
  options: { url?: string; changesCount?: number } = {}
): string {
  const lines = [recipe.title];
  if (recipe.description) lines.push("", recipe.description);
  lines.push("", recipe.servings ? `【材料（${recipe.servings}人分）】` : "【材料】");
  recipe.ingredients.forEach((item) => lines.push(`・${item.name}　${formatIngredientAmount(item) || "適量"}`));
  if (recipe.heat_sources.length > 0 || recipe.tools.length > 0) {
    lines.push("", "【使うもの】", [...recipe.heat_sources, ...recipe.tools].join("、"));
  }
  lines.push("", "【作り方】");
  recipe.steps.forEach((step, index) => lines.push(`${index + 1}. ${step.body}`));
  if (options.url) {
    const history = options.changesCount ? `${options.changesCount}回の改良を重ねたレシピ` : "改良の記録";
    lines.push("", `CookHubで${history}: ${options.url}`);
  }
  return lines.join("\n");
}

export function moveItem<T>(items: T[], index: number, offset: number): T[] {
  const target = index + offset;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

const FRACTIONS: [number, string][] = [
  [1 / 4, "1/4"],
  [1 / 3, "1/3"],
  [1 / 2, "1/2"],
  [2 / 3, "2/3"],
  [3 / 4, "3/4"],
];

export function formatQuantity(value: number): string {
  if (value >= 10) return String(Math.round(value));
  const whole = Math.floor(value);
  const rest = value - whole;
  if (rest < 0.05) return whole > 0 ? String(whole) : String(Math.round(value * 100) / 100);
  if (rest > 0.95) return String(whole + 1);
  const fraction = FRACTIONS.find(([v]) => Math.abs(rest - v) < 0.05);
  if (fraction) return whole > 0 ? `${whole}と${fraction[1]}` : fraction[1];
  return String(Math.round(value * 10) / 10);
}

// Matches "1と1/2", "1/2", "1.5" and "2" as single quantities.
const QUANTITY_PATTERN = /(\d+)と(\d+)\/(\d+)|(\d+)\/(\d+)|\d+(?:\.\d+)?/g;

export function scaleIngredientAmount(amount: number | string | null | undefined, ratio: number) {
  if (amount === null || amount === undefined || amount === "" || ratio === 1) return amount;
  if (typeof amount === "number") return formatQuantity(amount * ratio);
  return amount.replace(QUANTITY_PATTERN, (match, mixWhole, mixNum, mixDen, num, den) => {
    let value: number;
    if (mixWhole !== undefined) value = Number(mixWhole) + Number(mixNum) / Number(mixDen);
    else if (num !== undefined) value = Number(num) / Number(den);
    else value = Number(match);
    return Number.isFinite(value) ? formatQuantity(value * ratio) : match;
  });
}

export function formatCommitDate(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("ja-JP");
}

export function formatRelativeTime(value: string, now: number = Date.now()): string {
  const date = new Date(value);
  const diffMinutes = Math.floor((now - date.getTime()) / 60000);
  if (Number.isNaN(diffMinutes)) return "";
  if (diffMinutes < 1) return "たった今";
  if (diffMinutes < 60) return `${diffMinutes}分前`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}時間前`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}日前`;
  return date.toLocaleDateString("ja-JP");
}

export type FamilyTreeLayoutNode = {
  node: FamilyNode;
  depth: number;
  /** Column position; a parent sits midway between its children, so this can be fractional. */
  x: number;
};

export type FamilyTreeLink = {
  parentId: number;
  childIds: number[];
};

export type FamilyTreeLayout = {
  nodes: FamilyTreeLayoutNode[];
  links: FamilyTreeLink[];
  columns: number;
  depthCount: number;
};

export function layoutFamilyTree(nodes: FamilyNode[]): FamilyTreeLayout {
  const rows = flattenFamilyTree(nodes);
  const childrenById = new Map<number, number[]>();
  const stack: FamilyTreeRow[] = [];

  rows.forEach((row) => {
    while (stack.length > 0 && stack[stack.length - 1].depth >= row.depth) stack.pop();
    const parent = stack[stack.length - 1];
    if (parent) {
      const siblings = childrenById.get(parent.node.id) ?? [];
      siblings.push(row.node.id);
      childrenById.set(parent.node.id, siblings);
    }
    stack.push(row);
  });

  const xById = new Map<number, number>();
  let nextColumn = 0;
  rows.forEach((row) => {
    if (!childrenById.has(row.node.id)) {
      xById.set(row.node.id, nextColumn);
      nextColumn += 1;
    }
  });
  [...rows].reverse().forEach((row) => {
    const children = childrenById.get(row.node.id);
    if (children) {
      xById.set(row.node.id, (xById.get(children[0])! + xById.get(children[children.length - 1])!) / 2);
    }
  });

  return {
    nodes: rows.map((row) => ({ node: row.node, depth: row.depth, x: xById.get(row.node.id)! })),
    links: [...childrenById.entries()].map(([parentId, childIds]) => ({ parentId, childIds })),
    columns: nextColumn,
    depthCount: rows.reduce((max, row) => Math.max(max, row.depth + 1), 0),
  };
}

export function flattenFamilyTree(nodes: FamilyNode[]): FamilyTreeRow[] {
  const ids = new Set(nodes.map((node) => node.id));
  const childrenByParent = new Map<number | null, FamilyNode[]>();
  nodes.forEach((node) => {
    const parentId = node.tree_parent_id !== null && ids.has(node.tree_parent_id) ? node.tree_parent_id : null;
    const siblings = childrenByParent.get(parentId) ?? [];
    siblings.push(node);
    childrenByParent.set(parentId, siblings);
  });

  const rows: FamilyTreeRow[] = [];
  const stack = [...(childrenByParent.get(null) ?? [])].reverse().map((node) => ({ node, depth: 0 }));
  const visited = new Set<number>();

  while (stack.length > 0) {
    const { node, depth } = stack.pop()!;
    if (visited.has(node.id)) continue;
    visited.add(node.id);
    const children = childrenByParent.get(node.id) ?? [];
    rows.push({ node, depth, childCount: children.length });
    [...children].reverse().forEach((child) => stack.push({ node: child, depth: depth + 1 }));
  }

  return rows;
}
