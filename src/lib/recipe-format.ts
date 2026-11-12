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
  private: "公開済み・メンバーのみ",
  public_draft: "下書き・全体公開",
  private_draft: "下書き・メンバーのみ",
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
    { key: "visibility", label: isPrivate ? "メンバーのみ" : "全体公開", tone: isPrivate ? "private" : "public" },
  ];
}

// メンバー = オーナーと共同編集者
export function getRecipeStateNotice(recipe: RecipeState): string | null {
  switch (recipe.recipe_status) {
    case "private_draft":
      return "下書きです。公開範囲も「メンバーのみ」なので、オーナーと共同編集者だけが閲覧できます。";
    case "public_draft":
      return "下書きです。公開範囲は「全体公開」ですが、公開するまでオーナーと共同編集者以外には表示されません。";
    case "private":
      return "公開済みですが、公開範囲が「メンバーのみ」のため、オーナーと共同編集者以外には表示されません。";
    default:
      return null;
  }
}

export function formatIngredientAmount(ingredient: Pick<Ingredient, "amount" | "unit">): string {
  return [ingredient.amount, ingredient.unit]
    .filter((value) => value !== null && value !== undefined && value !== "")
    .join(" ");
}

export const SERVING_KEY = "人数";
export const SERVING_MAX = 99;

export function clampServings(n: number): number {
  return Math.min(SERVING_MAX, Math.max(1, Math.round(n)));
}

/** 「2人分」「3〜4人」などから先頭の人数を取り出す。数値がなければ null */
export function parseServings(value: string | null | undefined): number | null {
  const match = value?.match(/\d+/);
  return match ? clampServings(Number(match[0])) : null;
}

export function getRecipeServings(environment: Pick<Environment, "key_name" | "value">[]): number | null {
  return parseServings(environment.find((item) => item.key_name === SERVING_KEY)?.value);
}

const FRACTIONS: [number, string][] = [
  [1 / 4, "1/4"],
  [1 / 3, "1/3"],
  [1 / 2, "1/2"],
  [2 / 3, "2/3"],
  [3 / 4, "3/4"],
];

/** 料理向けに数量を読みやすく整形する（1.5 → 1と1/2、0.33 → 1/3） */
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

// 「1と1/2」「1/2」「1.5」「2」を1つの数として扱う
const QUANTITY_PATTERN = /(\d+)と(\d+)\/(\d+)|(\d+)\/(\d+)|\d+(?:\.\d+)?/g;

/**
 * 分量中の数値を ratio 倍する。「大さじ1」「1〜2」のような表記も数値部分だけ換算し、
 * 「少々」など数値を含まないものはそのまま返す。
 */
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

export type FamilyTreeLayoutNode = {
  node: FamilyNode;
  depth: number;
  /** 横位置（列の単位）。親は子の真ん中に来るので 0.5 刻みになりうる */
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

/**
 * 家系図を上から下へ枝分かれする図として並べる。葉を左から順に1列ずつ置き、
 * 親は最初と最後の子の真ん中に置く。木の形は flattenFamilyTree と同じ（見えない親・循環の扱いも同じ）。
 */
export function layoutFamilyTree(nodes: FamilyNode[]): FamilyTreeLayout {
  const rows = flattenFamilyTree(nodes);
  const childrenById = new Map<number, number[]>();
  const stack: FamilyTreeRow[] = [];

  // 先行順の並びから、各行の親（直前にある1段浅い行）を復元する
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
  // 逆順なら子が親より先に決まる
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
