import { apiClient, bearerAuthHeaders, readApiData, readApiLists, readApiRows, type ListRange } from "./api";
import type { Collaborator, CollaboratorRole, EditableRecipe, HomePageList, MyRecipesList, RecipePageList } from "./api-schema";
import type { SearchFilters } from "./recipe-format";

export * from "./recipe-format";
export * from "./units";

// Random public id; the sequential database id never leaves the API.
export type RecipeId = string;

export type Member = Omit<Collaborator, "created_at">;

type WithNullableId<Row> = Omit<Row, "id"> & { id: string | null };

// What the editor holds: a new recipe and its new lines have no id yet.
export type RecipeDraft = WithNullableId<Omit<EditableRecipe, "ingredients" | "steps">> & {
    ingredients: WithNullableId<EditableRecipe["ingredients"][number]>[];
    steps: WithNullableId<EditableRecipe["steps"][number]>[];
};

export type CookingReportDraft = { body: string; image_url: string | null };

export function searchRecipes({ searchText, tools, servings }: SearchFilters, { offset, limit }: ListRange<"recipes">, accessToken?: string | null) {
    return readApiLists(
        apiClient.GET("/api/recipes/search", {
            params: { query: { q: searchText.trim() || undefined, tool: tools, servings: servings ?? undefined, offset, limit } },
            headers: bearerAuthHeaders(accessToken),
        })
    );
}

// Equipment names anyone has used, most used first.
export const fetchSetupTagSuggestions = (searchText: string, accessToken?: string | null) =>
    readApiData(apiClient.GET("/api/recipes/setup-tags", { params: { query: { q: searchText } }, headers: bearerAuthHeaders(accessToken) }));

export const recognizeIngredient = (name: string, accessToken: string) =>
    readApiData(apiClient.GET("/api/recipes/ingredients", { params: { query: { q: name } }, headers: bearerAuthHeaders(accessToken) }));

// Signed-out viewers get an empty feed.
export const fetchHomeSections = (range: ListRange<HomePageList>, accessToken?: string | null) =>
    readApiLists(apiClient.GET("/api/recipes/home", { params: { query: range }, headers: bearerAuthHeaders(accessToken) }));

export const fetchMyRecipeGroups = (range: ListRange<MyRecipesList>, accessToken: string) =>
    readApiLists(apiClient.GET("/api/recipes/mine", { params: { query: range }, headers: bearerAuthHeaders(accessToken) }));

export const fetchRecipePage = (recipeId: RecipeId, range: ListRange<RecipePageList>, accessToken?: string | null) =>
    readApiLists(apiClient.GET("/api/recipes/{id}", { params: { path: { id: recipeId }, query: range }, headers: bearerAuthHeaders(accessToken) }));

export const fetchRecipeCommits = (recipeId: RecipeId, { offset, limit }: ListRange<"rows">, accessToken?: string | null) =>
    readApiRows(apiClient.GET("/api/recipes/{id}/commits", { params: { path: { id: recipeId }, query: { offset, limit } }, headers: bearerAuthHeaders(accessToken) }));

export const fetchCookingReports = (recipeId: RecipeId, { offset, limit }: ListRange<"rows">, accessToken?: string | null) =>
    readApiRows(apiClient.GET("/api/recipes/{id}/cooking-reports", { params: { path: { id: recipeId }, query: { offset, limit } }, headers: bearerAuthHeaders(accessToken) }));

export const sendCookingReport = (recipeId: RecipeId, report: CookingReportDraft, accessToken: string) =>
    readApiData(apiClient.POST("/api/recipes/{id}/cooking-reports", { params: { path: { id: recipeId } }, body: report, headers: bearerAuthHeaders(accessToken) }));

export const deleteCookingReport = (recipeId: RecipeId, reportId: number, accessToken: string) =>
    readApiData(apiClient.DELETE("/api/recipes/{id}/cooking-reports/{reportId}", { params: { path: { id: recipeId, reportId } }, headers: bearerAuthHeaders(accessToken) }));

export const fetchRecipeCommitDetail = (recipeId: RecipeId, commitId: string, accessToken?: string | null) =>
    readApiData(apiClient.GET("/api/recipes/{id}/commits/{commitId}", { params: { path: { id: recipeId, commitId } }, headers: bearerAuthHeaders(accessToken) }));

export const restoreRecipe = (recipeId: RecipeId, commitId: string, accessToken: string) =>
    readApiData(apiClient.POST("/api/recipes/{id}/commits/{commitId}/restore", { params: { path: { id: recipeId, commitId } }, headers: bearerAuthHeaders(accessToken) }));

export const fetchRecipeFamilyTree = (recipeId: RecipeId, accessToken?: string | null) =>
    readApiData(apiClient.GET("/api/recipes/{id}/family", { params: { path: { id: recipeId } }, headers: bearerAuthHeaders(accessToken) }));

export const starOrUnstarRecipe = (recipeId: RecipeId, shouldStar: boolean, accessToken: string) =>
    readApiData(apiClient.request(shouldStar ? "post" : "delete", "/api/recipes/{id}/star", { params: { path: { id: recipeId } }, headers: bearerAuthHeaders(accessToken) }));

export const fetchEditableRecipe = (recipeId: RecipeId, accessToken: string) =>
    readApiData(apiClient.GET("/api/recipes/{id}/edit", { params: { path: { id: recipeId } }, headers: bearerAuthHeaders(accessToken) }));

export const saveRecipe = (recipe: RecipeDraft, accessToken: string) =>
    readApiData(
        apiClient.PUT("/api/recipes", {
            body: { ...recipe, ingredients: recipe.ingredients.map(({ id, name, amount }) => ({ id, name, amount })) },
            headers: bearerAuthHeaders(accessToken),
        })
    );

export async function saveMembers(recipeId: RecipeId, savedMembers: Member[], editedMembers: Member[], accessToken: string) {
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

export const deleteRecipe = (recipeId: RecipeId, accessToken: string) =>
    readApiData(apiClient.DELETE("/api/recipes/{id}", { params: { path: { id: recipeId } }, headers: bearerAuthHeaders(accessToken) }));

export const forkRecipe = (recipeId: RecipeId, accessToken: string, commitId?: string) => {
    const headers = bearerAuthHeaders(accessToken);
    if (commitId === undefined) return readApiData(apiClient.POST("/api/recipes/{id}/fork", { params: { path: { id: recipeId } }, headers }));
    return readApiData(apiClient.POST("/api/recipes/{id}/commits/{commitId}/fork", { params: { path: { id: recipeId, commitId } }, headers }));
};

export const fetchCollaborators = (recipeId: RecipeId, accessToken: string) =>
    readApiData(apiClient.GET("/api/recipes/{id}/collaborators", { params: { path: { id: recipeId } }, headers: bearerAuthHeaders(accessToken) }));

export const addCollaborator = (recipeId: RecipeId, username: string, role: CollaboratorRole, accessToken: string) =>
    readApiData(apiClient.POST("/api/recipes/{id}/collaborators", { params: { path: { id: recipeId } }, body: { username, role }, headers: bearerAuthHeaders(accessToken) }));

export const setCollaboratorRole = (recipeId: RecipeId, userId: number, role: CollaboratorRole, accessToken: string) =>
    readApiData(
        apiClient.PATCH("/api/recipes/{id}/collaborators/{userId}", { params: { path: { id: recipeId, userId } }, body: { role }, headers: bearerAuthHeaders(accessToken) })
    );

export const removeCollaborator = (recipeId: RecipeId, userId: number, accessToken: string) =>
    readApiData(apiClient.DELETE("/api/recipes/{id}/collaborators/{userId}", { params: { path: { id: recipeId, userId } }, headers: bearerAuthHeaders(accessToken) }));
