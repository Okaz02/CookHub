import type { FamilyMember, RecipeDetail, Variant } from "./api-schema";
import { stratify, tree } from "d3-hierarchy";
import { formatAmountText, parseQuantity } from "./units.ts";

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
export function formatIngredientAmount(ingredient: { amount: number | string | null; unit: string | null }): string {
  return formatAmountText({ amount: parseQuantity(ingredient.amount), unit: ingredient.unit || null });
}

export function formatGrams(grams: number): string {
  return `${Math.round(grams * 10) / 10}g`;
}

export function formatGramsDelta(gramsDelta: number): string {
  const roundedGramsDelta = Math.round(gramsDelta * 10) / 10;
  if (roundedGramsDelta === 0) return "±0g";
  return `${roundedGramsDelta > 0 ? "+" : "−"}${Math.abs(roundedGramsDelta)}g`;
}

export function addTool(tools: string[], typedToolName: string): string[] {
  const toolName = typedToolName.trim();
  return toolName === "" || tools.includes(toolName) ? tools : [...tools, toolName];
}

export type SearchFilters = {
  searchText: string;
  // Recipes that list tools, all of them in here; empty means no tool filter.
  tools: string[];
  servings: number | null;
};

export type SearchUrlParams = { q?: string; tool?: string | string[]; tools?: string | string[]; servings?: string };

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

export function filtersFromSearchUrlParams(urlParams: SearchUrlParams): SearchFilters {
  const commaSeparatedTools = [urlParams.tools ?? []].flat().flatMap((commaSeparatedText) => commaSeparatedText.split(","));
  const parsedServings = Number(urlParams.servings);
  return {
    searchText: urlParams.q ?? "",
    tools: commaSeparatedTools.concat(urlParams.tool ?? []).reduce<string[]>(addTool, []),
    servings: Number.isInteger(parsedServings) && parsedServings > 0 ? clampServings(parsedServings) : null,
  };
}

export function formatSetup(recipe: { servings: number | null; tools: string[] }): string {
  return [recipe.servings ? `${recipe.servings}人分` : null, ...recipe.tools]
    .filter(Boolean)
    .join(" ・ ");
}

// Plain text laid out like a typical recipe posting form, for pasting into other sites.
export function formatRecipeForSharing(recipe: RecipeDetail, recipeUrl: string): string {
  const textLines = [recipe.title];
  if (recipe.description) textLines.push("", recipe.description);
  textLines.push("", recipe.servings ? `【材料（${recipe.servings}人分）】` : "【材料】");
  recipe.ingredients.forEach((ingredient) => textLines.push(`・${ingredient.name}　${formatIngredientAmount(ingredient) || "適量"}`));
  if (recipe.tools.length > 0) {
    textLines.push("", "【使うもの】", recipe.tools.join("、"));
  }
  textLines.push("", "【作り方】");
  recipe.steps.forEach((step, index) => textLines.push(`${index + 1}. ${step.body}`));
  const improvementHistoryLabel = recipe.changes_count > 0 ? `${recipe.changes_count}回の改良を重ねたレシピ` : "改良の記録";
  textLines.push("", `CookHubで${improvementHistoryLabel}: ${recipeUrl}`);
  return textLines.join("\n");
}

export function formatCommitDate(isoDateText: string): string {
  return new Date(isoDateText).toLocaleString("ja-JP");
}

export function formatRelativeTime(isoDateText: string): string {
  const diffMinutes = Math.floor((Date.now() - new Date(isoDateText).getTime()) / 60000);
  if (diffMinutes < 1) return "たった今";
  if (diffMinutes < 60) return `${diffMinutes}分前`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}時間前`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}日前`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}か月前`;
  return `${Math.floor(diffDays / 365)}年前`;
}

const FAMILY_TREE_ROOT_ID = "family-tree-root";

// Places each recipe with d3-hierarchy's tidy tree. Recipes whose parent is not in the list hang
// from one invisible root, so a family cut short still lays out as one tree.
export function layoutFamilyTree(nodes: FamilyMember[]) {
  if (nodes.length === 0) return { nodes: [], links: [], columnCount: 0, depthCount: 0 };
  const nodeIds = new Set(nodes.map((node) => node.id));
  const familyTreeRoot = tree<FamilyMember | null>().nodeSize([1, 1])(
    stratify<FamilyMember | null>()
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
