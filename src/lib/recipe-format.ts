import type { FamilyNode, Ingredient, RecipeContent, RecipeId, Variant, Visibility } from "./api-recipe";
import { formatAmountText, parseQuantity } from "./units.ts";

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

// Same notation as the editor's amount field, so "200g" reads the same everywhere.
export function formatIngredientAmount(ingredient: Pick<Ingredient, "amount" | "unit">): string {
  return formatAmountText({ amount: parseQuantity(ingredient.amount), unit: ingredient.unit || null });
}

export function formatGrams(value: number): string {
  return `${Math.round(value * 10) / 10}g`;
}

// "−0.8g" / "+0.4g" / "±0g", the way a change reads in a proposal.
export function formatGramsDelta(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  if (rounded === 0) return "±0g";
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)}g`;
}

export const TASTE_LABEL = {
  saltiness: { light: "薄い", right: "ちょうどいい", strong: "しょっぱい" },
  sweetness: { light: "甘さ控えめ", right: "ちょうどいい", strong: "甘い" },
} as const;

export type SearchFilters = {
  q: string;
  heat: string[];
  // Recipes that list tools, all of them in here; empty means no tool filter.
  tools: string[];
  servings: number | null;
};

export type SearchParams = { q?: string; heat?: string; tools?: string; servings?: string };

export const EMPTY_FILTERS: SearchFilters = { q: "", heat: [], tools: [], servings: null };

export function hasSearchCriteria({ q, heat, tools, servings }: SearchFilters): boolean {
  return q.trim() !== "" || heat.length > 0 || tools.length > 0 || servings !== null;
}

export function countFilters({ heat, tools, servings }: SearchFilters): number {
  return heat.length + tools.length + (servings !== null ? 1 : 0);
}

export function filtersFromSetup(
  setup: { servings: number | null; heat_sources: string[]; tools: string[] },
  q = ""
): SearchFilters {
  return { q, heat: [...setup.heat_sources], tools: [...setup.tools], servings: setup.servings };
}

export function hasSameSetup(a: SearchFilters, b: SearchFilters): boolean {
  const same = (x: string[], y: string[]) => x.length === y.length && x.every((item) => y.includes(item));
  return a.servings === b.servings && same(a.heat, b.heat) && same(a.tools, b.tools);
}

export function filtersToParams({ q, heat, tools, servings }: SearchFilters): SearchParams {
  const params: SearchParams = {};
  if (q.trim()) params.q = q.trim();
  if (heat.length > 0) params.heat = heat.join(",");
  if (tools.length > 0) params.tools = tools.join(",");
  if (servings !== null) params.servings = String(servings);
  return params;
}

export function filtersFromParams(params: SearchParams): SearchFilters {
  const list = (value?: string) => (value ? value.split(",").filter(Boolean) : []);
  const servings = Number(params.servings);
  return {
    q: params.q ?? "",
    heat: list(params.heat),
    tools: list(params.tools),
    servings: Number.isInteger(servings) && servings > 0 ? clampServings(servings) : null,
  };
}

export function formatSetup(recipe: { servings: number | null; heat_sources: string[]; tools: string[] }): string {
  return [recipe.servings ? `${recipe.servings}人分` : null, ...recipe.heat_sources, ...recipe.tools]
    .filter(Boolean)
    .join(" ・ ");
}

export type RecipeGroup<T> = { title: string; recipes: T[]; shared: boolean };

// Groups for the post tab; empty groups are left out.
export function groupMyRecipes<T extends { visibility: Visibility }>(own: T[], shared: T[]): RecipeGroup<T>[] {
  return [
    { title: "公開中", recipes: own.filter((recipe) => recipe.visibility === "public"), shared: false },
    { title: "非公開", recipes: own.filter((recipe) => recipe.visibility === "private"), shared: false },
    { title: "共同編集中", recipes: shared, shared: true },
  ].filter((group) => group.recipes.length > 0);
}

export type ProfileRecipeView = "recipes" | "arrangements" | "stars";

export function recipesForProfile<T extends { is_fork: boolean; stars_count: number }>(view: ProfileRecipeView, recipes: T[]): T[] {
  if (view === "recipes") return recipes.filter((recipe) => !recipe.is_fork);
  if (view === "arrangements") return recipes.filter((recipe) => recipe.is_fork);
  return [...recipes].sort((a, b) => b.stars_count - a.stars_count);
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
  parentId: RecipeId;
  childIds: RecipeId[];
};

export type FamilyTreeLayout = {
  nodes: FamilyTreeLayoutNode[];
  links: FamilyTreeLink[];
  columns: number;
  depthCount: number;
};

export function layoutFamilyTree(nodes: FamilyNode[]): FamilyTreeLayout {
  const rows = flattenFamilyTree(nodes);
  const childrenById = new Map<RecipeId, RecipeId[]>();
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

  const xById = new Map<RecipeId, number>();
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
  const childrenByParent = new Map<RecipeId | null, FamilyNode[]>();
  nodes.forEach((node) => {
    const parentId = node.tree_parent_id !== null && ids.has(node.tree_parent_id) ? node.tree_parent_id : null;
    const siblings = childrenByParent.get(parentId) ?? [];
    siblings.push(node);
    childrenByParent.set(parentId, siblings);
  });

  const rows: FamilyTreeRow[] = [];
  const stack = [...(childrenByParent.get(null) ?? [])].reverse().map((node) => ({ node, depth: 0 }));
  const visited = new Set<RecipeId>();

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
