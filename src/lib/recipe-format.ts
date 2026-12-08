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

const FEED_ACTION_LABEL_BY_KIND: Record<string, string> = {
  create: "レシピを作りました",
  arrange: "アレンジを作りました",
  merge: "提案を取り込みました",
  restore: "以前の作り方に戻しました",
};

export function feedActionLabel(feedEventKind: string): string {
  return FEED_ACTION_LABEL_BY_KIND[feedEventKind] ?? "レシピを更新しました";
}

// The API fills in "<action>: <title>" when no message was written; that only repeats the card.
const AUTO_GENERATED_MESSAGE_PATTERN = /^(レシピを作成|レシピを更新|以前の作り方に戻す): /;

export function userWrittenFeedMessage(message: string): string | null {
  if (AUTO_GENERATED_MESSAGE_PATTERN.test(message)) return null;
  return message.replace(/^提案を取り込み: /, "");
}

export const MAX_SERVINGS = 99;

export function clampServings(servingsCount: number): number {
  return Math.min(MAX_SERVINGS, Math.max(1, Math.round(servingsCount)));
}

// Same notation as the editor's amount field, so "200g" reads the same everywhere.
export function formatIngredientAmount(ingredient: Pick<Ingredient, "amount" | "unit">): string {
  return formatAmountText({ amount: parseQuantity(ingredient.amount), unit: ingredient.unit || null });
}

export function formatGrams(grams: number): string {
  return `${Math.round(grams * 10) / 10}g`;
}

// "−0.8g" / "+0.4g" / "±0g", the way a change reads in a proposal.
export function formatGramsDelta(gramsDelta: number): string {
  const roundedGramsDelta = Math.round(gramsDelta * 10) / 10;
  if (roundedGramsDelta === 0) return "±0g";
  return `${roundedGramsDelta > 0 ? "+" : "−"}${Math.abs(roundedGramsDelta)}g`;
}

export type SearchFilters = {
  searchText: string;
  // Recipes that list tools, all of them in here; empty means no tool filter.
  tools: string[];
  servings: number | null;
};

export type SearchUrlParams = { q?: string; tools?: string; servings?: string };

export const EMPTY_SEARCH_FILTERS: SearchFilters = { searchText: "", tools: [], servings: null };

export function hasSearchCriteria({ searchText, tools, servings }: SearchFilters): boolean {
  return searchText.trim() !== "" || tools.length > 0 || servings !== null;
}

export function countActiveSetupFilters({ tools, servings }: SearchFilters): number {
  return tools.length + (servings !== null ? 1 : 0);
}

export function filtersFromSetup(
  setup: { servings: number | null; tools: string[] },
  searchText = ""
): SearchFilters {
  return { searchText, tools: [...setup.tools], servings: setup.servings };
}

export function hasSameSetup(leftFilters: SearchFilters, rightFilters: SearchFilters): boolean {
  const hasSameItems = (leftItems: string[], rightItems: string[]) => leftItems.length === rightItems.length && leftItems.every((leftItem) => rightItems.includes(leftItem));
  return leftFilters.servings === rightFilters.servings && hasSameItems(leftFilters.tools, rightFilters.tools);
}

export function filtersToSearchUrlParams({ searchText, tools, servings }: SearchFilters): SearchUrlParams {
  const urlParams: SearchUrlParams = {};
  if (searchText.trim()) urlParams.q = searchText.trim();
  if (tools.length > 0) urlParams.tools = tools.join(",");
  if (servings !== null) urlParams.servings = String(servings);
  return urlParams;
}

export function filtersFromSearchUrlParams(urlParams: SearchUrlParams): SearchFilters {
  const splitCommaSeparated = (commaSeparatedText?: string) => (commaSeparatedText ? commaSeparatedText.split(",").filter(Boolean) : []);
  const parsedServings = Number(urlParams.servings);
  return {
    searchText: urlParams.q ?? "",
    tools: splitCommaSeparated(urlParams.tools),
    servings: Number.isInteger(parsedServings) && parsedServings > 0 ? clampServings(parsedServings) : null,
  };
}

export function formatSetup(recipe: { servings: number | null; tools: string[] }): string {
  return [recipe.servings ? `${recipe.servings}人分` : null, ...recipe.tools]
    .filter(Boolean)
    .join(" ・ ");
}

export type RecipeGroup<T> = { title: string; recipes: T[]; isShared: boolean };

// Groups for the post tab; empty groups are left out.
export function groupMyRecipes<T extends { visibility: Visibility }>(ownRecipes: T[], sharedRecipes: T[]): RecipeGroup<T>[] {
  return [
    { title: "公開中", recipes: ownRecipes.filter((recipe) => recipe.visibility === "public"), isShared: false },
    { title: "非公開", recipes: ownRecipes.filter((recipe) => recipe.visibility === "private"), isShared: false },
    { title: "共同編集中", recipes: sharedRecipes, isShared: true },
  ].filter((group) => group.recipes.length > 0);
}

export type ProfileRecipeView = "recipes" | "arrangements" | "stars";

export function recipesForProfile<T extends { is_fork: boolean; stars_count: number }>(profileView: ProfileRecipeView, recipes: T[]): T[] {
  if (profileView === "recipes") return recipes.filter((recipe) => !recipe.is_fork);
  if (profileView === "arrangements") return recipes.filter((recipe) => recipe.is_fork);
  return [...recipes].sort((recipeA, recipeB) => recipeB.stars_count - recipeA.stars_count);
}

// Plain text laid out like a typical recipe posting form, for pasting into other sites.
export function formatRecipeForSharing(
  recipe: Pick<RecipeContent, "title" | "description" | "servings" | "tools" | "ingredients" | "steps">,
  sharingOptions: { url?: string; changesCount?: number } = {}
): string {
  const textLines = [recipe.title];
  if (recipe.description) textLines.push("", recipe.description);
  textLines.push("", recipe.servings ? `【材料（${recipe.servings}人分）】` : "【材料】");
  recipe.ingredients.forEach((ingredient) => textLines.push(`・${ingredient.name}　${formatIngredientAmount(ingredient) || "適量"}`));
  if (recipe.tools.length > 0) {
    textLines.push("", "【使うもの】", recipe.tools.join("、"));
  }
  textLines.push("", "【作り方】");
  recipe.steps.forEach((step, index) => textLines.push(`${index + 1}. ${step.body}`));
  if (sharingOptions.url) {
    const improvementHistoryLabel = sharingOptions.changesCount ? `${sharingOptions.changesCount}回の改良を重ねたレシピ` : "改良の記録";
    textLines.push("", `CookHubで${improvementHistoryLabel}: ${sharingOptions.url}`);
  }
  return textLines.join("\n");
}

export function moveItem<T>(items: T[], index: number, offset: number): T[] {
  const targetIndex = index + offset;
  if (targetIndex < 0 || targetIndex >= items.length) return items;
  const reorderedItems = [...items];
  [reorderedItems[index], reorderedItems[targetIndex]] = [reorderedItems[targetIndex], reorderedItems[index]];
  return reorderedItems;
}

export function isHttpUrl(text: string): boolean {
  return /^https?:\/\//i.test(text);
}

export function formatCommitDate(isoDateText: string | null | undefined): string {
  if (!isoDateText) return "";
  const commitDate = new Date(isoDateText);
  if (Number.isNaN(commitDate.getTime())) return "";
  return commitDate.toLocaleString("ja-JP");
}

export function formatRelativeTime(isoDateText: string, nowMs: number = Date.now()): string {
  const pastDate = new Date(isoDateText);
  const diffMinutes = Math.floor((nowMs - pastDate.getTime()) / 60000);
  if (Number.isNaN(diffMinutes)) return "";
  if (diffMinutes < 1) return "たった今";
  if (diffMinutes < 60) return `${diffMinutes}分前`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}時間前`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}日前`;
  return pastDate.toLocaleDateString("ja-JP");
}

export type FamilyTreeLayoutNode = {
  node: FamilyNode;
  depth: number;
  /** Column position; a parent sits midway between its children, so this can be fractional. */
  column: number;
};

export type FamilyTreeLink = {
  parentId: RecipeId;
  childIds: RecipeId[];
};

export type FamilyTreeLayout = {
  nodes: FamilyTreeLayoutNode[];
  links: FamilyTreeLink[];
  columnCount: number;
  depthCount: number;
};

export function layoutFamilyTree(nodes: FamilyNode[]): FamilyTreeLayout {
  const rows = flattenFamilyTree(nodes);
  const childrenById = new Map<RecipeId, RecipeId[]>();
  const ancestorStack: FamilyTreeRow[] = [];

  rows.forEach((row) => {
    while (ancestorStack.length > 0 && ancestorStack[ancestorStack.length - 1].depth >= row.depth) ancestorStack.pop();
    const parent = ancestorStack[ancestorStack.length - 1];
    if (parent) {
      const siblings = childrenById.get(parent.node.id) ?? [];
      siblings.push(row.node.id);
      childrenById.set(parent.node.id, siblings);
    }
    ancestorStack.push(row);
  });

  const columnById = new Map<RecipeId, number>();
  let nextColumn = 0;
  rows.forEach((row) => {
    if (!childrenById.has(row.node.id)) {
      columnById.set(row.node.id, nextColumn);
      nextColumn += 1;
    }
  });
  [...rows].reverse().forEach((row) => {
    const children = childrenById.get(row.node.id);
    if (children) {
      columnById.set(row.node.id, (columnById.get(children[0])! + columnById.get(children[children.length - 1])!) / 2);
    }
  });

  return {
    nodes: rows.map((row) => ({ node: row.node, depth: row.depth, column: columnById.get(row.node.id)! })),
    links: [...childrenById.entries()].map(([parentId, childIds]) => ({ parentId, childIds })),
    columnCount: nextColumn,
    depthCount: rows.reduce((maxDepthCount, row) => Math.max(maxDepthCount, row.depth + 1), 0),
  };
}

export function flattenFamilyTree(nodes: FamilyNode[]): FamilyTreeRow[] {
  const nodeIds = new Set(nodes.map((node) => node.id));
  const childrenByParent = new Map<RecipeId | null, FamilyNode[]>();
  nodes.forEach((node) => {
    const parentId = node.tree_parent_id !== null && nodeIds.has(node.tree_parent_id) ? node.tree_parent_id : null;
    const siblings = childrenByParent.get(parentId) ?? [];
    siblings.push(node);
    childrenByParent.set(parentId, siblings);
  });

  const rows: FamilyTreeRow[] = [];
  const pendingNodes = [...(childrenByParent.get(null) ?? [])].reverse().map((node) => ({ node, depth: 0 }));
  const visited = new Set<RecipeId>();

  while (pendingNodes.length > 0) {
    const { node, depth } = pendingNodes.pop()!;
    if (visited.has(node.id)) continue;
    visited.add(node.id);
    const children = childrenByParent.get(node.id) ?? [];
    rows.push({ node, depth, childCount: children.length });
    [...children].reverse().forEach((child) => pendingNodes.push({ node: child, depth: depth + 1 }));
  }

  return rows;
}
