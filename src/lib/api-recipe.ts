import { request, authHeaders } from "./api"

export {
    buildCompareSections,
    clampServings,
    environmentKey,
    getRecipeServings,
    parseServings,
    scaleIngredientAmount,
    SERVING_KEY,
    SERVING_MAX,
    flattenFamilyTree,
    layoutFamilyTree,
    formatCommitDate,
    formatEnvironment,
    formatIngredientAmount,
    formatRelativeTime,
    getCommitAuthorName,
    getForkTypeLabel,
    getRecipeStateBadges,
    getRecipeStateNotice,
    isChangedRow,
    isDraftStatus,
    isHttpUrl,
    isPrivateStatus,
    RECIPE_STATUS_LABEL,
    toRecipeStatus,
} from "./recipe-format"
export type {
    CompareRow,
    CompareSection,
    FamilyTreeLayout,
    FamilyTreeLayoutNode,
    FamilyTreeLink,
    FamilyTreeRow,
    RecipeState,
    RecipeStateBadge,
    RecipeStateTone,
} from "./recipe-format"

export type Owner = {
    user_id: number;
    username: string;
};

export type Permissions = {
    admin: boolean;
    push: boolean;
    pull: boolean;
};

export type RecipeStatus = "public" | "private" | "public_draft" | "private_draft";

export type ForkType = "original" | "arrange" | "port";

export type Recipe = {
    id: number;
    title: string;
    description: string | null;
    owner: Owner;
    recipe_status: RecipeStatus;
    thumbnail: string | null;
    permissions: Permissions;
    default_branch: string;
    is_fork: boolean;
    fork_type: ForkType;
    parent_recipe_id: number | null;
    stars_count: number;
    created_at: string;
    updated_at: string;
};

export type Environment = {
    id?: number | null;
    key_name: string;
    value: string;
};

export type Ingredient = {
    id?: number | null;
    name: string;
    amount: number | string | null;
    unit: string | null;
};

export type Step = {
    id?: number | null;
    body: string;
    image_url: string | null;
};

export type CommitAuthor = {
    username: string | null;
    email: string | null;
};

export type Commit = {
    sha: string;
    message: string;
    author: CommitAuthor;
    date: string;
};

export type DiffRow = {
    diff_type: "added" | "modified" | "removed";
    [key: string]: unknown;
};

export type RecipeContent = {
    title: string;
    description: string | null;
    thumbnail: string | null;
    recipe_status: RecipeStatus;
    environment: Environment[];
    ingredients: Ingredient[];
    steps: Step[];
};

export type CommitDetail = Commit & {
    changes: {
        info: DiffRow[];
        environment: DiffRow[];
        ingredients: DiffRow[];
        steps: DiffRow[];
    };
    snapshot: RecipeContent | null;
};

export type RecipeDetail = Recipe & {
    environment: Environment[];
    ingredients: Ingredient[];
    steps: Step[];
    latest_commit: Commit | null;
    starred?: boolean;
};

export type FamilyNode = Recipe & {
    environment: Environment[];
    tree_parent_id: number | null;
};

export type RecipesResponse = {
    ok: boolean;
    data: Recipe[];
};

export type RecipeResponse = {
    ok: boolean;
    commit?: string | null;
    data: RecipeDetail;
};

export type CommitsResponse = {
    ok: boolean;
    data: Commit[];
};

export type CommitResponse = {
    ok: boolean;
    data: CommitDetail;
};

export type FamilyResponse = {
    ok: boolean;
    data: {
        current_id: number;
        nodes: FamilyNode[];
        truncated: boolean;
    };
};

export type StarResponse = {
    ok: boolean;
    commit?: string | null;
    data: {
        starred: boolean;
        stars_count: number;
    };
};

export type RecipeInput = {
    title?: string;
    description?: string | null;
    recipe_status?: RecipeStatus;
    thumbnail?: string | null;
    environment?: Environment[];
    ingredients?: Ingredient[];
    steps?: Step[];
    commit_message?: string;
};

export type ForkInput = RecipeInput & {
    fork_type?: Exclude<ForkType, "original">;
};

export async function getTrend(token?: string | null): Promise<RecipesResponse> {
    return request<RecipesResponse>("/api/recipes/trend", {
        method: "GET",
        headers: authHeaders(token),
    });
}

export async function getUserRecipe(token: string): Promise<RecipesResponse> {
    return request<RecipesResponse>("/api/recipes/mine", {
        method: "GET",
        headers: authHeaders(token),
    });
}

export async function getSharedRecipes(token: string): Promise<RecipesResponse> {
    return request<RecipesResponse>("/api/recipes/shared", {
        method: "GET",
        headers: authHeaders(token),
    });
}

export type Collaborator = Owner & {
    created_at: string;
};

export type CollaboratorsResponse = {
    ok: boolean;
    data: {
        owner: Owner;
        collaborators: Collaborator[];
    };
};

export async function getCollaborators(id: number, token: string): Promise<CollaboratorsResponse> {
    return request<CollaboratorsResponse>(`/api/recipes/${id}/collaborators`, {
        method: "GET",
        headers: authHeaders(token),
    });
}

export async function addCollaborator(
    id: number,
    username: string,
    token: string
): Promise<{ ok: boolean; commit?: string | null; data: Collaborator }> {
    return request(`/api/recipes/${id}/collaborators`, {
        method: "POST",
        headers: authHeaders(token),
        body: JSON.stringify({ username }),
    });
}

export async function removeCollaborator(
    id: number,
    userId: number,
    token: string
): Promise<{ ok: boolean; commit?: string | null; data: { user_id: number } }> {
    return request(`/api/recipes/${id}/collaborators/${userId}`, {
        method: "DELETE",
        headers: authHeaders(token),
    });
}

export async function getRecipe(id: number, token?: string | null): Promise<RecipeResponse> {
    return request<RecipeResponse>(`/api/recipes/${id}`, {
        method: "GET",
        headers: authHeaders(token),
    });
}

export async function getRecipeCommits(id: number, token?: string | null): Promise<CommitsResponse> {
    return request<CommitsResponse>(`/api/recipes/${id}/commits`, {
        method: "GET",
        headers: authHeaders(token),
    });
}

export async function getRecipeCommit(id: number, commitId: string, token?: string | null): Promise<CommitResponse> {
    return request<CommitResponse>(`/api/recipes/${id}/commits/${commitId}`, {
        method: "GET",
        headers: authHeaders(token),
    });
}

export async function restoreRecipe(id: number, commitId: string, token: string): Promise<RecipeResponse> {
    return request<RecipeResponse>(`/api/recipes/${id}/commits/${commitId}/restore`, {
        method: "POST",
        headers: authHeaders(token),
    });
}

export async function getRecipeFamily(id: number, token?: string | null): Promise<FamilyResponse> {
    return request<FamilyResponse>(`/api/recipes/${id}/family`, {
        method: "GET",
        headers: authHeaders(token),
    });
}

export async function setRecipeStar(id: number, starred: boolean, token: string): Promise<StarResponse> {
    return request<StarResponse>(`/api/recipes/${id}/star`, {
        method: starred ? "POST" : "DELETE",
        headers: authHeaders(token),
    });
}

export async function createRecipe(input: RecipeInput, token: string): Promise<RecipeResponse> {
    return request<RecipeResponse>("/api/recipes", {
        method: "POST",
        headers: authHeaders(token),
        body: JSON.stringify(input),
    });
}

export async function updateRecipe(id: number, input: RecipeInput, token: string): Promise<RecipeResponse> {
    return request<RecipeResponse>(`/api/recipes/${id}`, {
        method: "PATCH",
        headers: authHeaders(token),
        body: JSON.stringify(input),
    });
}

export async function deleteRecipe(id: number, token: string): Promise<{ ok: boolean; commit?: string | null; data: { id: number } }> {
    return request(`/api/recipes/${id}`, {
        method: "DELETE",
        headers: authHeaders(token),
    });
}

export async function forkRecipe(id: number, input: ForkInput, token: string): Promise<RecipeResponse> {
    return request<RecipeResponse>(`/api/recipes/${id}/fork`, {
        method: "POST",
        headers: authHeaders(token),
        body: JSON.stringify(input),
    });
}
