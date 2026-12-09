import { sendApiRequest, bearerAuthHeaders } from "./api";
import type { PullRequest } from "./api-pull-request";
import type { UserSummary } from "./api-user";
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

export type ChangedAmount = {
    amount: number | null;
    unit: string | null;
    grams: number | null;
};

// name is the column: title, servings, name, amount, body, image_url, sort_order, ...
export type ChangedField = {
    name: string;
    from: unknown;
    to: unknown;
    // Only on a modified amount whose weights are both known.
    grams_delta?: number | null;
};

export type ChangeRow = {
    diff_type: "added" | "modified" | "removed";
    subject: { kind: "ingredient"; name: string } | { kind: "step"; number: number } | null;
    fields: ChangedField[];
};

// Only the sections that changed, in the order info → tools → ingredients → steps.
export type RecipeChanges = {
    section: "info" | "tools" | "ingredients" | "steps";
    rows: ChangeRow[];
}[];

export type RecipeContent = {
    title: string;
    description: string | null;
    thumbnail: string | null;
    servings: number | null;
    // The equipment (器具) the recipe needs; heat sources such as IH or ガス are listed here too.
    tools: string[];
    ingredients: Ingredient[];
    steps: Step[];
};

export type CommitDetail = Commit & {
    changes: RecipeChanges;
    snapshot: RecipeContent | null;
    nutrition: Nutrition | null;
    permissions: Permissions;
};

export type RecipeDetail = Recipe & RecipeContent & {
    nutrition: Nutrition;
    variant: Variant;
    parent: { id: RecipeId; title: string; owner: Owner } | null;
    latest_commit: Commit | null;
    starred: boolean;
};

export type FamilyNode = Recipe & {
    tools: string[];
    variant: Variant;
    tree_parent_id: RecipeId | null;
};

// GET /api/recipes/:id: the detail plus everything else the recipe screen shows.
export type RecipePage = RecipeDetail & {
    arrangements: FamilyNode[];
    other_setup_recipes: FamilyNode[];
    serving_variants: FamilyNode[];
    pull_requests: PullRequest[];
    open_pull_requests_count: number;
    recent_commits: Commit[];
    commits_count: number;
};

type ApiOkResponseWithCommit<T> = { ok: boolean; commit?: string | null; data: T };

export type RecipeInput = Partial<RecipeContent> & {
    visibility?: Visibility;
    commit_message?: string;
};

export type CollaboratorRole = "editor" | "viewer";

export type Collaborator = Owner & {
    role: CollaboratorRole;
    created_at: string;
};

function fetchApiData<T>(path: string, accessToken?: string | null) {
    return sendApiRequest<ApiOkResponseWithCommit<T>>(path, { method: "GET", headers: bearerAuthHeaders(accessToken) });
}

function sendApiMutation<T>(method: string, path: string, accessToken: string, requestBody?: unknown) {
    return sendApiRequest<ApiOkResponseWithCommit<T>>(path, {
        method,
        headers: bearerAuthHeaders(accessToken),
        body: requestBody === undefined ? undefined : JSON.stringify(requestBody),
    });
}


// Users are only matched when there is a keyword.
export type RecipeAndUserSearchResults = { recipes: Recipe[]; users: UserSummary[] };

export function searchRecipes({ searchText, tools, servings }: SearchFilters, accessToken?: string | null) {
    const searchParams = new URLSearchParams();
    if (searchText.trim()) searchParams.set("q", searchText.trim());
    if (tools.length > 0) searchParams.set("tools", tools.join(","));
    if (servings !== null) searchParams.set("servings", String(servings));
    return fetchApiData<RecipeAndUserSearchResults>(`/api/recipes/search?${searchParams.toString()}`, accessToken);
}

// Equipment names anyone has used, most used first.
export const fetchSetupTagSuggestions = (searchText: string) =>
    fetchApiData<{ name: string; count: number }[]>(`/api/recipes/setup-tags?${new URLSearchParams({ q: searchText }).toString()}`);

export const fetchIngredientSuggestions = (searchText: string) =>
    fetchApiData<{ name: string; registered: boolean; count: number }[]>(`/api/recipes/ingredients?${new URLSearchParams({ q: searchText }).toString()}`);


export type FeedEvent = {
    id: number;
    kind: "create" | "update" | "arrange" | "merge" | "restore";
    message: string;
    // What the author wrote, which proposal was merged or where an arrangement came from; null for generated messages.
    feed_note: string | null;
    commit: string | null;
    created_at: string;
    actor: Owner;
    recipe: { id: RecipeId; title: string; thumbnail: string | null };
};

export type HomeSections = { feed_events: FeedEvent[]; active_recipes: Recipe[]; popular_recipes: Recipe[] };

// Signed-out viewers get an empty feed.
export const fetchHomeSections = (accessToken?: string | null) => fetchApiData<HomeSections>("/api/recipes/home", accessToken);

// Your recipes grouped the way the post tab shows them.
export type MyRecipeGroups = { public_recipes: Recipe[]; private_recipes: Recipe[]; shared_recipes: Recipe[] };
export const fetchMyRecipeGroups = (accessToken: string) => fetchApiData<MyRecipeGroups>("/api/recipes/mine", accessToken);


export const fetchRecipeDetail = (recipeId: RecipeId, accessToken?: string | null) => fetchApiData<RecipeDetail>(`/api/recipes/${recipeId}`, accessToken);
export const fetchRecipePage = (recipeId: RecipeId, accessToken?: string | null) => fetchApiData<RecipePage>(`/api/recipes/${recipeId}`, accessToken);

export const fetchRecipeCommits = (recipeId: RecipeId, accessToken?: string | null) => fetchApiData<Commit[]>(`/api/recipes/${recipeId}/commits`, accessToken);

export const fetchRecipeCommitDetail = (recipeId: RecipeId, commitId: string, accessToken?: string | null) =>
    fetchApiData<CommitDetail>(`/api/recipes/${recipeId}/commits/${commitId}`, accessToken);

export const restoreRecipe = (recipeId: RecipeId, commitId: string, accessToken: string) =>
    sendApiMutation<RecipeDetail>("POST", `/api/recipes/${recipeId}/commits/${commitId}/restore`, accessToken);

export const fetchRecipeFamilyTree = (recipeId: RecipeId, accessToken?: string | null) =>
    fetchApiData<{ current_id: RecipeId; nodes: FamilyNode[]; truncated: boolean }>(`/api/recipes/${recipeId}/family`, accessToken);

export const starOrUnstarRecipe = (recipeId: RecipeId, shouldStar: boolean, accessToken: string) =>
    sendApiMutation<{ starred: boolean; stars_count: number }>(shouldStar ? "POST" : "DELETE", `/api/recipes/${recipeId}/star`, accessToken);

export const createRecipe = (recipeInput: RecipeInput, accessToken: string) => sendApiMutation<RecipeDetail>("POST", "/api/recipes", accessToken, recipeInput);

export const updateRecipe = (recipeId: RecipeId, recipeInput: RecipeInput, accessToken: string) =>
    sendApiMutation<RecipeDetail>("PATCH", `/api/recipes/${recipeId}`, accessToken, recipeInput);

export const deleteRecipe = (recipeId: RecipeId, accessToken: string) => sendApiMutation<{ id: RecipeId }>("DELETE", `/api/recipes/${recipeId}`, accessToken);

export const forkRecipe = (recipeId: RecipeId, accessToken: string) => sendApiMutation<RecipeDetail>("POST", `/api/recipes/${recipeId}/fork`, accessToken, {});

export const fetchCollaborators = (recipeId: RecipeId, accessToken: string) =>
    fetchApiData<{ owner: Owner; collaborators: Collaborator[] }>(`/api/recipes/${recipeId}/collaborators`, accessToken);

export const addCollaborator = (recipeId: RecipeId, username: string, role: CollaboratorRole, accessToken: string) =>
    sendApiMutation<Collaborator>("POST", `/api/recipes/${recipeId}/collaborators`, accessToken, { username, role });

export const setCollaboratorRole = (recipeId: RecipeId, userId: number, role: CollaboratorRole, accessToken: string) =>
    sendApiMutation<{ user_id: number; role: CollaboratorRole }>("PATCH", `/api/recipes/${recipeId}/collaborators/${userId}`, accessToken, { role });

export const removeCollaborator = (recipeId: RecipeId, userId: number, accessToken: string) =>
    sendApiMutation<{ user_id: number }>("DELETE", `/api/recipes/${recipeId}/collaborators/${userId}`, accessToken);

type MemberWithRole = { user_id: number; username: string; role: CollaboratorRole };

// Sends what changed between the saved members and the edited ones: added, re-roled, removed.
export async function syncCollaborators(recipeId: RecipeId, savedMembers: MemberWithRole[], editedMembers: MemberWithRole[], accessToken: string) {
    const findSameUser = (members: MemberWithRole[], member: MemberWithRole) => members.find((candidate) => candidate.user_id === member.user_id);
    await Promise.allSettled([
        ...editedMembers.map((member) => {
            const savedMember = findSameUser(savedMembers, member);
            if (!savedMember) return addCollaborator(recipeId, member.username, member.role, accessToken);
            if (savedMember.role !== member.role) return setCollaboratorRole(recipeId, member.user_id, member.role, accessToken);
            return null;
        }),
        ...savedMembers.filter((member) => !findSameUser(editedMembers, member)).map((member) => removeCollaborator(recipeId, member.user_id, accessToken)),
    ]);
}