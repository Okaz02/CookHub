import { fetchApiData, fetchApiLists, fetchApiRows, sendApiMutation, type ListRange } from "./api";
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

type Permissions = {
    admin: boolean;
    push: boolean;
    pull: boolean;
    member: boolean;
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

type Step = {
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

type RecipeContent = {
    title: string;
    description: string | null;
    thumbnail: string | null;
    servings: number | null;
    // The equipment (器具) the recipe needs; heat sources such as IH or ガス are listed here too.
    tools: string[];
    ingredients: Ingredient[];
    steps: Step[];
};

type CommitDetail = Commit & {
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

type RecipePage = RecipeDetail & {
    arrangements: FamilyNode[];
    other_setup_recipes: FamilyNode[];
    serving_variants: FamilyNode[];
    pull_requests: PullRequest[];
    open_pull_requests_count: number;
    // Only for the owner: the proposal sent from this recipe that still waits for an answer.
    pending_proposal: PullRequest | null;
    recent_commits: Commit[];
    commits_count: number;
};

export type CollaboratorRole = "editor" | "viewer";

export type EditableRecipe = {
    id: RecipeId | null;
    title: string;
    description: string;
    thumbnail: string | null;
    servings: number | null;
    tools: string[];
    ingredients: { id: string | null; name: string; amount: string; registered: boolean }[];
    steps: { id: string | null; body: string; image_url: string | null }[];
    visibility: Visibility | null;
    commit_message: string;
};

export type Collaborator = Owner & { role: CollaboratorRole };

// Users are only matched when there is a keyword.
export type RecipeAndUserSearchResults = { recipes: (Recipe & { missing_tools: string[] })[]; users: UserSummary[] };

export function searchRecipes({ searchText, tools, servings }: SearchFilters, range: ListRange, accessToken?: string | null) {
    const searchParams = new URLSearchParams();
    if (searchText.trim()) searchParams.set("q", searchText.trim());
    tools.forEach((tool) => searchParams.append("tool", tool));
    if (servings !== null) searchParams.set("servings", String(servings));
    return fetchApiLists<RecipeAndUserSearchResults>(`/api/recipes/search?${searchParams.toString()}`, range, accessToken);
}

// Equipment names anyone has used, most used first.
export const fetchSetupTagSuggestions = (searchText: string, accessToken?: string | null) =>
    fetchApiData<{ name: string; count: number }[]>(`/api/recipes/setup-tags?${new URLSearchParams({ q: searchText }).toString()}`, accessToken);

export const recognizeIngredient = (name: string, accessToken: string) =>
    fetchApiData<{ registered: boolean }>(`/api/recipes/ingredients?${new URLSearchParams({ q: name }).toString()}`, accessToken);

type FeedEvent = {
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

export type ArrangeSuggestion = {
    recipe: Recipe;
    reason: "nearby" | "nationwide" | "seen_long_ago";
    prefecture: string | null;
    last_viewed_at: string | null;
    latest_arrangement: { id: RecipeId; title: string } | null;
};

type HomeSections = { arrange_suggestions: ArrangeSuggestion[]; feed_events: FeedEvent[]; active_recipes: Recipe[]; popular_recipes: Recipe[] };

// Signed-out viewers get an empty feed.
export const fetchHomeSections = (range: ListRange, accessToken?: string | null) => fetchApiLists<HomeSections>("/api/recipes/home", range, accessToken);

export type MyRecipeGroups = { public_recipes: Recipe[]; private_recipes: Recipe[]; shared_recipes: Recipe[] };
export const fetchMyRecipeGroups = (range: ListRange, accessToken: string) => fetchApiLists<MyRecipeGroups>("/api/recipes/mine", range, accessToken);

export const fetchRecipePage = (recipeId: RecipeId, range: ListRange, accessToken?: string | null) =>
    fetchApiLists<RecipePage>(`/api/recipes/${recipeId}`, range, accessToken);

export const fetchRecipeCommits = (recipeId: RecipeId, range: ListRange, accessToken?: string | null) =>
    fetchApiRows<Commit>(`/api/recipes/${recipeId}/commits`, range, accessToken);

export const fetchRecipeCommitDetail = (recipeId: RecipeId, commitId: string, accessToken?: string | null) =>
    fetchApiData<CommitDetail>(`/api/recipes/${recipeId}/commits/${commitId}`, accessToken);

export const restoreRecipe = (recipeId: RecipeId, commitId: string, accessToken: string) =>
    sendApiMutation<RecipeDetail>("POST", `/api/recipes/${recipeId}/commits/${commitId}/restore`, accessToken);

export const fetchRecipeFamilyTree = (recipeId: RecipeId, accessToken?: string | null) =>
    fetchApiData<{ current_id: RecipeId; nodes: FamilyNode[]; truncated: boolean }>(`/api/recipes/${recipeId}/family`, accessToken);

export const starOrUnstarRecipe = (recipeId: RecipeId, shouldStar: boolean, accessToken: string) =>
    sendApiMutation<{ starred: boolean; stars_count: number }>(shouldStar ? "POST" : "DELETE", `/api/recipes/${recipeId}/star`, accessToken);

export const fetchEditableRecipe = (recipeId: RecipeId, accessToken: string) => fetchApiData<EditableRecipe>(`/api/recipes/${recipeId}/edit`, accessToken);

export const saveRecipe = (recipe: EditableRecipe, accessToken: string) =>
    sendApiMutation<RecipeDetail>("PUT", "/api/recipes", accessToken, {
        ...recipe,
        ingredients: recipe.ingredients.map(({ id, name, amount }) => ({ id, name, amount })),
    });

export async function saveMembers(recipeId: RecipeId, savedMembers: Collaborator[], editedMembers: Collaborator[], accessToken: string) {
    const savedRoles = new Map(savedMembers.map(({ user_id, role }) => [user_id, role]));
    const editedIds = new Set(editedMembers.map(({ user_id }) => user_id));
    const removedMembers = savedMembers.filter(({ user_id }) => !editedIds.has(user_id));
    // First, because a full list refuses new members.
    await Promise.all(removedMembers.map(({ user_id }) => removeCollaborator(recipeId, user_id, accessToken)));

    const changedMembers = editedMembers.filter(({ user_id, role }) => savedRoles.get(user_id) !== role);
    await Promise.all(
        changedMembers.map(({ user_id, username, role }) =>
            savedRoles.has(user_id) ? setCollaboratorRole(recipeId, user_id, role, accessToken) : addCollaborator(recipeId, username, role, accessToken)
        )
    );
}

export const deleteRecipe = (recipeId: RecipeId, accessToken: string) => sendApiMutation<{ id: RecipeId }>("DELETE", `/api/recipes/${recipeId}`, accessToken);

export const forkRecipe = (recipeId: RecipeId, accessToken: string) => sendApiMutation<RecipeDetail>("POST", `/api/recipes/${recipeId}/fork`, accessToken, {});

export const fetchCollaborators = (recipeId: RecipeId, accessToken: string) =>
    fetchApiData<{ owner: Owner; collaborators: Collaborator[]; followed_users: UserSummary[] }>(`/api/recipes/${recipeId}/collaborators`, accessToken);

export const addCollaborator = (recipeId: RecipeId, username: string, role: CollaboratorRole, accessToken: string) =>
    sendApiMutation<Collaborator>("POST", `/api/recipes/${recipeId}/collaborators`, accessToken, { username, role });

export const setCollaboratorRole = (recipeId: RecipeId, userId: number, role: CollaboratorRole, accessToken: string) =>
    sendApiMutation<{ user_id: number; role: CollaboratorRole }>("PATCH", `/api/recipes/${recipeId}/collaborators/${userId}`, accessToken, { role });

export const removeCollaborator = (recipeId: RecipeId, userId: number, accessToken: string) =>
    sendApiMutation<{ user_id: number }>("DELETE", `/api/recipes/${recipeId}/collaborators/${userId}`, accessToken);
