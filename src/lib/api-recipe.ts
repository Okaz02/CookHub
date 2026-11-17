import { request, authHeaders } from "./api";
import type { SearchFilters } from "./recipe-format";

export * from "./recipe-format";
export * from "./units";

// Random public id; the sequential database id never leaves the API.
export type RecipeId = string;

export type Owner = {
    user_id: number;
    username: string;
    avatar_url: string | null;
};

export type Permissions = {
    admin: boolean;
    push: boolean;
    pull: boolean;
};

export type Visibility = "public" | "private";

export type Variant = "original" | "arrange" | "port";

export type Recipe = {
    id: RecipeId;
    title: string;
    description: string | null;
    thumbnail: string | null;
    servings: number | null;
    visibility: Visibility;
    owner: Owner;
    permissions: Permissions;
    is_fork: boolean;
    parent_recipe_id: RecipeId | null;
    stars_count: number;
    changes_count: number;
    arrangements_count: number;
    last_change: string | null;
    created_at: string;
    updated_at: string;
};

export type Ingredient = {
    id?: string | null;
    name: string;
    amount: number | string | null;
    unit: string | null;
    // Read-only, from the API's 日本食品標準成分表 dictionary.
    grams?: number | null;
    grams_per_ml?: number | null;
    grams_per_piece?: number | null;
    food?: { code: string; name: string; exact: boolean } | null;
};

// Salt (食塩相当量) and 糖質 in g, per serving when per_serving is true.
export type Nutrition = {
    per_serving: boolean;
    salt: number;
    sugar: number;
    counted: string[];
    unknown: string[];
    unmeasured: string[];
    guessed: { name: string; food: string }[];
};

export type Step = {
    id?: string | null;
    body: string;
    image_url: string | null;
};

export type Commit = {
    sha: string;
    message: string;
    author: { username: string | null };
    date: string;
};

export type DiffRow = {
    diff_type: "added" | "modified" | "removed";
    [key: string]: unknown;
};

export type RecipeChanges = {
    info: DiffRow[];
    tools: DiffRow[];
    ingredients: DiffRow[];
    steps: DiffRow[];
};

export type RecipeContent = {
    title: string;
    description: string | null;
    thumbnail: string | null;
    servings: number | null;
    heat_sources: string[];
    tools: string[];
    ingredients: Ingredient[];
    steps: Step[];
};

export type CommitDetail = Commit & {
    changes: RecipeChanges;
    snapshot: RecipeContent | null;
    nutrition: Nutrition | null;
};

export type RecipeDetail = Recipe & RecipeContent & {
    nutrition: Nutrition;
    variant: Variant;
    parent: { id: RecipeId; title: string; owner: Owner } | null;
    latest_commit: Commit | null;
    starred: boolean;
};

export type FamilyNode = Recipe & {
    heat_sources: string[];
    tools: string[];
    variant: Variant;
    tree_parent_id: RecipeId | null;
};

type Ok<T> = { ok: boolean; commit?: string | null; data: T };

export type RecipeInput = Partial<RecipeContent> & {
    visibility?: Visibility;
    commit_message?: string;
};

export type CollaboratorRole = "editor" | "viewer";

export type Collaborator = Owner & {
    role: CollaboratorRole;
    created_at: string;
};

function get<T>(path: string, token?: string | null) {
    return request<Ok<T>>(path, { method: "GET", headers: authHeaders(token) });
}

function send<T>(method: string, path: string, token: string, body?: unknown) {
    return request<Ok<T>>(path, {
        method,
        headers: authHeaders(token),
        body: body === undefined ? undefined : JSON.stringify(body),
    });
}

export const getPopularRecipes = (token?: string | null) => get<Recipe[]>("/api/recipes/popular", token);

export function searchRecipes({ q, heat, tools, servings }: SearchFilters, token?: string | null) {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (heat.length > 0) params.set("heat", heat.join(","));
    if (tools.length > 0) params.set("tools", tools.join(","));
    if (servings !== null) params.set("servings", String(servings));
    return get<Recipe[]>(`/api/recipes/search?${params.toString()}`, token);
}

export type SetupTagKind = "heat" | "tool";

export const getSetupTags = (kind: SetupTagKind, q: string) =>
    get<{ name: string; count: number }[]>(`/api/recipes/setup-tags?${new URLSearchParams({ kind, q }).toString()}`);

export const getIngredientSuggestions = (q: string) =>
    get<{ name: string; registered: boolean; count: number }[]>(`/api/recipes/ingredients?${new URLSearchParams({ q }).toString()}`);

export const getActiveRecipes = (token?: string | null) => get<Recipe[]>("/api/recipes/active", token);

export type FeedEvent = {
    id: number;
    kind: "create" | "update" | "arrange" | "merge" | "restore";
    message: string;
    commit: string | null;
    created_at: string;
    actor: Owner;
    recipe: { id: RecipeId; title: string; thumbnail: string | null };
};

export const getFeed = (token: string) => get<FeedEvent[]>("/api/recipes/feed", token);

export const getMyRecipes = (token: string) => get<Recipe[]>("/api/recipes/mine", token);

export const getSharedRecipes = (token: string) => get<Recipe[]>("/api/recipes/shared", token);

export const getRecipe = (id: RecipeId, token?: string | null) => get<RecipeDetail>(`/api/recipes/${id}`, token);

export const getRecipeCommits = (id: RecipeId, token?: string | null) => get<Commit[]>(`/api/recipes/${id}/commits`, token);

export const getRecipeCommit = (id: RecipeId, commitId: string, token?: string | null) =>
    get<CommitDetail>(`/api/recipes/${id}/commits/${commitId}`, token);

export const restoreRecipe = (id: RecipeId, commitId: string, token: string) =>
    send<RecipeDetail>("POST", `/api/recipes/${id}/commits/${commitId}/restore`, token);

export const getRecipeFamily = (id: RecipeId, token?: string | null) =>
    get<{ current_id: RecipeId; nodes: FamilyNode[]; truncated: boolean }>(`/api/recipes/${id}/family`, token);

export const setRecipeStar = (id: RecipeId, starred: boolean, token: string) =>
    send<{ starred: boolean; stars_count: number }>(starred ? "POST" : "DELETE", `/api/recipes/${id}/star`, token);

export const createRecipe = (input: RecipeInput, token: string) => send<RecipeDetail>("POST", "/api/recipes", token, input);

export const updateRecipe = (id: RecipeId, input: RecipeInput, token: string) =>
    send<RecipeDetail>("PATCH", `/api/recipes/${id}`, token, input);

export const deleteRecipe = (id: RecipeId, token: string) => send<{ id: RecipeId }>("DELETE", `/api/recipes/${id}`, token);

export type PortOptions = { servings?: number | null; grams?: boolean };

export const forkRecipe = (id: RecipeId, token: string, port: PortOptions = {}) =>
    send<RecipeDetail>("POST", `/api/recipes/${id}/fork`, token, port);

export type PortPreview = { servings: number | null; ratio: number; ingredients: Ingredient[]; nutrition: Nutrition };

// What forkRecipe with the same options would make, without making it.
export function getPortPreview(id: RecipeId, { servings, grams }: PortOptions, token?: string | null) {
    const params = new URLSearchParams();
    if (servings) params.set("servings", String(servings));
    if (grams) params.set("grams", "true");
    return get<PortPreview>(`/api/recipes/${id}/port?${params.toString()}`, token);
}

export type Taste = "light" | "right" | "strong";

// A 「作ってみた」report: which version was cooked and how it tasted.
export type Issue = {
    id: number;
    recipe_id: RecipeId;
    author: Owner;
    commit: { sha: string; message: string | null; date: string | null } | null;
    is_latest: boolean;
    servings: number | null;
    saltiness: Taste | null;
    sweetness: Taste | null;
    content: string | null;
    status: "open" | "closed";
    created_at: string;
    closed_at: string | null;
};

export type TasteCount = Record<Taste, number>;

export type IssueSummary = { commit: string | null; count: number; saltiness: TasteCount; sweetness: TasteCount };

export type IssueInput = {
    saltiness?: Taste | null;
    sweetness?: Taste | null;
    content?: string;
    servings?: number | null;
};

export const getIssues = (id: RecipeId, token?: string | null) =>
    get<{ issues: Issue[]; summary: IssueSummary }>(`/api/recipes/${id}/issues`, token);

export const createIssue = (id: RecipeId, input: IssueInput, token: string) => send<Issue>("POST", `/api/recipes/${id}/issues`, token, input);

export const closeIssue = (id: RecipeId, issueId: number, token: string) =>
    send<Issue>("POST", `/api/recipes/${id}/issues/${issueId}/close`, token);

export const getCollaborators = (id: RecipeId, token: string) =>
    get<{ owner: Owner; collaborators: Collaborator[] }>(`/api/recipes/${id}/collaborators`, token);

export const addCollaborator = (id: RecipeId, username: string, role: CollaboratorRole, token: string) =>
    send<Collaborator>("POST", `/api/recipes/${id}/collaborators`, token, { username, role });

export const setCollaboratorRole = (id: RecipeId, userId: number, role: CollaboratorRole, token: string) =>
    send<{ user_id: number; role: CollaboratorRole }>("PATCH", `/api/recipes/${id}/collaborators/${userId}`, token, { role });

export const removeCollaborator = (id: RecipeId, userId: number, token: string) =>
    send<{ user_id: number }>("DELETE", `/api/recipes/${id}/collaborators/${userId}`, token);
