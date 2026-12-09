import type { FamilyNode, Ingredient, RecipeContent, RecipeId, Variant, Visibility } from "./api-recipe";
import { stratify, tree } from "d3-hierarchy";
import { formatAmountText, parseQuantity } from "./units.ts";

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
  // Horizontal position of the card's centre, in columns from the left edge; a parent sits between its children.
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

const FAMILY_TREE_ROOT_ID = "family-tree-root";

// Places each recipe with d3-hierarchy's tidy tree. Recipes whose parent is not in the list hang
// from one invisible root, so a family cut short still lays out as one tree.
export function layoutFamilyTree(nodes: FamilyNode[]): FamilyTreeLayout {
  if (nodes.length === 0) return { nodes: [], links: [], columnCount: 0, depthCount: 0 };
  const nodeIds = new Set(nodes.map((node) => node.id));
  const familyTreeRoot = tree<FamilyNode | null>().nodeSize([1, 1])(
    stratify<FamilyNode | null>()
      .id((node) => (node ? node.id : FAMILY_TREE_ROOT_ID))
      .parentId((node) => {
        if (!node) return null;
        return node.tree_parent_id !== null && nodeIds.has(node.tree_parent_id) ? node.tree_parent_id : FAMILY_TREE_ROOT_ID;
      })([null, ...nodes])
  );

  const recipeNodes = familyTreeRoot.descendants().filter((treeNode) => treeNode.data !== null);
  const leftmostX = Math.min(...recipeNodes.map((treeNode) => treeNode.x));
  return {
    nodes: recipeNodes.map((treeNode) => ({ node: treeNode.data!, depth: treeNode.depth - 1, column: treeNode.x - leftmostX })),
    links: recipeNodes
      .filter((treeNode) => treeNode.children)
      .map((treeNode) => ({ parentId: treeNode.data!.id, childIds: treeNode.children!.map((child) => child.data!.id) })),
    columnCount: Math.max(...recipeNodes.map((treeNode) => treeNode.x)) - leftmostX + 1,
    depthCount: familyTreeRoot.height,
  };
}
