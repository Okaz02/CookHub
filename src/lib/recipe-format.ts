import type {
  CommitAuthor,
  Environment,
  FamilyNode,
  ForkType,
  Ingredient,
  RecipeContent,
  RecipeStatus,
} from "./api-recipe";

export type RecipeStateTone = "draft" | "private" | "public";

export type RecipeStateBadge = {
  key: "status" | "visibility";
  label: string;
  tone: RecipeStateTone;
};

export type RecipeState = { recipe_status: RecipeStatus };

export type CompareRow = {
  key: string;
  label: string;
  before: string | null;
  after: string | null;
};

export type CompareSection = {
  title: string;
  rows: CompareRow[];
  showUnchanged: boolean;
};

export type FamilyTreeRow = {
  node: FamilyNode;
  depth: number;
  childCount: number;
};

export const RECIPE_STATUS_LABEL: Record<RecipeStatus, string> = {
  public: "公開済み・全体公開",
  private: "公開済み・自分のみ",
  public_draft: "下書き・全体公開",
  private_draft: "下書き・自分のみ",
};

export function isDraftStatus(status: RecipeStatus): boolean {
  return status === "public_draft" || status === "private_draft";
}

export function isPrivateStatus(status: RecipeStatus): boolean {
  return status === "private" || status === "private_draft";
}

export function toRecipeStatus(isDraft: boolean, isPrivate: boolean): RecipeStatus {
  if (isDraft) {
    return isPrivate ? "private_draft" : "public_draft";
  }
  return isPrivate ? "private" : "public";
}

export function getForkTypeLabel(forkType: ForkType): string {
  if (forkType === "port") return "移植";
  if (forkType === "arrange") return "アレンジ";
  return "オリジナル";
}

export function getRecipeStateBadges(recipe: RecipeState): RecipeStateBadge[] {
  const isDraft = isDraftStatus(recipe.recipe_status);
  const isPrivate = isPrivateStatus(recipe.recipe_status);
  return [
    { key: "status", label: isDraft ? "下書き" : "公開済み", tone: isDraft ? "draft" : "public" },
    { key: "visibility", label: isPrivate ? "自分のみ" : "全体公開", tone: isPrivate ? "private" : "public" },
  ];
}

export function getRecipeStateNotice(recipe: RecipeState): string | null {
  switch (recipe.recipe_status) {
    case "private_draft":
      return "下書きです。公開範囲も「自分のみ」なので、自分だけが閲覧できます。";
    case "public_draft":
      return "下書きです。公開範囲は「全体公開」ですが、公開するまで他の人には表示されません。";
    case "private":
      return "公開済みですが、公開範囲が「自分のみ」のため他の人には表示されません。";
    default:
      return null;
  }
}

export function formatIngredientAmount(ingredient: Pick<Ingredient, "amount" | "unit">): string {
  return [ingredient.amount, ingredient.unit]
    .filter((value) => value !== null && value !== undefined && value !== "")
    .join(" ");
}

export function formatEnvironment(environment: Pick<Environment, "key_name" | "value">[]): string {
  return environment.map((item) => `${item.key_name}: ${item.value}`).join(" / ");
}

export function environmentKey(environment: Pick<Environment, "key_name" | "value">[]): string {
  return environment
    .map((item) => `${item.key_name}=${item.value}`)
    .sort()
    .join("|");
}

export function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

export function getCommitAuthorName(author: CommitAuthor | null | undefined): string {
  return author?.username || author?.email || "unknown";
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

function unionKeys(beforeKeys: string[], afterKeys: string[]): string[] {
  const keys = [...afterKeys];
  const seen = new Set(afterKeys);
  beforeKeys.forEach((key) => {
    if (!seen.has(key)) {
      seen.add(key);
      keys.push(key);
    }
  });
  return keys;
}

type Entry = { key: string; label: string; value: string };

function toOccurrenceEntries<T>(items: T[], nameOf: (item: T) => string, valueOf: (item: T) => string): Entry[] {
  const seen = new Map<string, number>();
  return items.map((item) => {
    const name = nameOf(item);
    const occurrence = (seen.get(name) ?? 0) + 1;
    seen.set(name, occurrence);
    return {
      key: `${name}#${occurrence}`,
      label: occurrence > 1 ? `${name}（${occurrence}）` : name,
      value: valueOf(item),
    };
  });
}

function compareEntries(beforeEntries: Entry[], afterEntries: Entry[]): CompareRow[] {
  const beforeMap = new Map(beforeEntries.map((entry) => [entry.key, entry]));
  const afterMap = new Map(afterEntries.map((entry) => [entry.key, entry]));
  return unionKeys([...beforeMap.keys()], [...afterMap.keys()]).map((key) => {
    const before = beforeMap.get(key);
    const after = afterMap.get(key);
    return {
      key,
      label: after?.label ?? before?.label ?? key,
      before: before?.value ?? null,
      after: after?.value ?? null,
    };
  });
}

export function isChangedRow(row: CompareRow): boolean {
  return row.before !== row.after;
}

export function buildCompareSections(before: RecipeContent, after: RecipeContent): CompareSection[] {
  const environmentEntries = (content: RecipeContent) =>
    toOccurrenceEntries(content.environment, (item) => item.key_name, (item) => item.value);
  const ingredientEntries = (content: RecipeContent) =>
    toOccurrenceEntries(content.ingredients, (item) => item.name, (item) => formatIngredientAmount(item) || "適量");
  const stepCount = Math.max(before.steps.length, after.steps.length);

  return [
    {
      title: "レシピ情報",
      showUnchanged: false,
      rows: [
        { key: "title", label: "タイトル", before: before.title, after: after.title },
        { key: "description", label: "説明", before: before.description, after: after.description },
      ],
    },
    {
      title: "必須環境",
      showUnchanged: true,
      rows: compareEntries(environmentEntries(before), environmentEntries(after)),
    },
    {
      title: "材料",
      showUnchanged: true,
      rows: compareEntries(ingredientEntries(before), ingredientEntries(after)),
    },
    {
      title: "手順",
      showUnchanged: false,
      rows: Array.from({ length: stepCount }, (_, index) => ({
        key: String(index),
        label: `手順 ${index + 1}`,
        before: before.steps[index]?.body ?? null,
        after: after.steps[index]?.body ?? null,
      })),
    },
  ];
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
