import { request, authHeaders } from "./api";

export * from "./recipe-format";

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
    id: number;
    title: string;
    description: string | null;
    thumbnail: string | null;
    servings: number | null;
    visibility: Visibility;
    owner: Owner;
    permissions: Permissions;
    is_fork: boolean;
    parent_recipe_id: number | null;
    stars_count: number;
    created_at: string;
    updated_at: string;
};

export type Ingredient = {
    id?: string | null;
    name: string;
    amount: number | string | null;
    unit: string | null;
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
    tools: string[];
    ingredients: Ingredient[];
    steps: Step[];
};

export type CommitDetail = Commit & {
    changes: RecipeChanges;
    snapshot: RecipeContent | null;
};

export type RecipeDetail = Recipe & RecipeContent & {
    variant: Variant;
    parent: { id: number; title: string; owner: Owner } | null;
    latest_commit: Commit | null;
    starred: boolean;
};

export type FamilyNode = Recipe & {
    tools: string[];
    variant: Variant;
    tree_parent_id: number | null;
};

type Ok<T> = { ok: boolean; commit?: string | null; data: T };

export type RecipeInput = Partial<RecipeContent> & {
    visibility?: Visibility;
    commit_message?: string;
};

export type Collaborator = Owner & {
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

export const searchRecipes = (query: string, token?: string | null) =>
    get<Recipe[]>(`/api/recipes/search?q=${encodeURIComponent(query)}`, token);

export const getFeed = (token: string) => get<Recipe[]>("/api/recipes/feed", token);

export const getMyRecipes = (token: string) => get<Recipe[]>("/api/recipes/mine", token);

export const getSharedRecipes = (token: string) => get<Recipe[]>("/api/recipes/shared", token);

export const getRecipe = (id: number, token?: string | null) => get<RecipeDetail>(`/api/recipes/${id}`, token);

export const getRecipeCommits = (id: number, token?: string | null) => get<Commit[]>(`/api/recipes/${id}/commits`, token);

export const getRecipeCommit = (id: number, commitId: string, token?: string | null) =>
    get<CommitDetail>(`/api/recipes/${id}/commits/${commitId}`, token);

export const restoreRecipe = (id: number, commitId: string, token: string) =>
    send<RecipeDetail>("POST", `/api/recipes/${id}/commits/${commitId}/restore`, token);

export const getRecipeFamily = (id: number, token?: string | null) =>
    get<{ current_id: number; nodes: FamilyNode[]; truncated: boolean }>(`/api/recipes/${id}/family`, token);

export const setRecipeStar = (id: number, starred: boolean, token: string) =>
    send<{ starred: boolean; stars_count: number }>(starred ? "POST" : "DELETE", `/api/recipes/${id}/star`, token);

export const createRecipe = (input: RecipeInput, token: string) => send<RecipeDetail>("POST", "/api/recipes", token, input);

export const updateRecipe = (id: number, input: RecipeInput, token: string) =>
    send<RecipeDetail>("PATCH", `/api/recipes/${id}`, token, input);

export const deleteRecipe = (id: number, token: string) => send<{ id: number }>("DELETE", `/api/recipes/${id}`, token);

export const forkRecipe = (id: number, token: string) => send<RecipeDetail>("POST", `/api/recipes/${id}/fork`, token, {});

export const getCollaborators = (id: number, token: string) =>
    get<{ owner: Owner; collaborators: Collaborator[] }>(`/api/recipes/${id}/collaborators`, token);

export const addCollaborator = (id: number, username: string, token: string) =>
    send<Collaborator>("POST", `/api/recipes/${id}/collaborators`, token, { username });

export const removeCollaborator = (id: number, userId: number, token: string) =>
    send<{ user_id: number }>("DELETE", `/api/recipes/${id}/collaborators/${userId}`, token);
