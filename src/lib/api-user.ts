import { API_BASE_URL, ApiError, bearerAuthHeaders, fetchApiData, sendApiMutation, usesCookieSession } from "./api";
import type { Account } from "./api-login";
import type { Recipe } from "./api-recipe";
import type { PullRequest } from "./api-pull-request";

export type UserStats = {
    recipes_count: number;
    arrangements_count: number;
    stars_received: number;
    followers_count: number;
    following_count: number;
    proposals_merged: number;
    proposals_closed: number;
    proposals_open: number;
    followed_by_viewer: boolean;
};

export type UserSummary = {
    user_id: number;
    username: string;
    avatar_url: string | null;
    bio?: string | null;
};

export type UserProfile = UserStats & UserSummary & { bio: string | null };

// GET /api/users/:username: the profile with the recipes the viewer can see, split the way profiles show them.
export type UserPage = UserProfile & { original_recipes: Recipe[]; arrangements: Recipe[] };

// GET /api/users/me: your own page, with the proposals you received and sent.
export type OwnPage = UserPage & { received_pull_requests: PullRequest[]; sent_pull_requests: PullRequest[] };

const userApiPath = (username: string) => `/api/users/${encodeURIComponent(username)}`;

export function fetchUserPage(username: string, accessToken?: string | null) {
    return fetchApiData<UserPage>(userApiPath(username), accessToken);
}

export function fetchOwnPage(accessToken: string) {
    return fetchApiData<OwnPage>("/api/users/me", accessToken);
}

export function searchUsers(query: string) {
    return fetchApiData<UserSummary[]>(`/api/users?q=${encodeURIComponent(query)}`);
}

// Your own list includes your private recipes when the access token is yours.
export function fetchUserRecipesByStars(username: string, accessToken?: string | null) {
    return fetchApiData<Recipe[]>(`${userApiPath(username)}/recipes?sort=stars`, accessToken);
}

export function followOrUnfollowUser(username: string, shouldFollow: boolean, accessToken: string) {
    return sendApiMutation<{ following: boolean }>(shouldFollow ? "POST" : "DELETE", `${userApiPath(username)}/follow`, accessToken);
}

export function fetchFollowers(username: string) {
    return fetchApiData<UserSummary[]>(`${userApiPath(username)}/followers`);
}

export function fetchFollowedUsers(username: string) {
    return fetchApiData<UserSummary[]>(`${userApiPath(username)}/following`);
}

export function updateProfile(profileChanges: { avatar_url?: string | null; bio?: string | null }, accessToken: string) {
    return sendApiMutation<Account>("PATCH", "/api/users/me", accessToken, profileChanges);
}

export async function uploadImage(localImageUri: string, accessToken: string): Promise<string> {
    const imageBlob = await (await fetch(localImageUri)).blob();
    let response: Response;
    try {
        response = await fetch(`${API_BASE_URL}/api/uploads/images`, {
            method: "POST",
            credentials: usesCookieSession ? "include" : "omit",
            headers: {
                "Content-Type": imageBlob.type || "application/octet-stream",
                ...(usesCookieSession ? { "X-CookHub-Client": "web" } : {}),
                ...bearerAuthHeaders(accessToken),
            },
            body: imageBlob,
        });
    } catch {
        throw new ApiError(0, "サーバーに接続できませんでした。");
    }
    const parsedResponseBody = await response.json().catch(() => null);
    if (!response.ok) {
        throw new ApiError(response.status, parsedResponseBody?.error ?? "画像のアップロードに失敗しました。");
    }
    return parsedResponseBody.data.url;
}

export type Kitchen = {
    id: number;
    name: string;
    servings: number | null;
    tools: string[];
};

export type KitchenInput = Omit<Kitchen, "id">;

export function fetchMyKitchens(accessToken: string) {
    return fetchApiData<Kitchen[]>("/api/users/me/kitchens", accessToken);
}

export function saveKitchen(kitchen: KitchenInput & { id?: number }, accessToken: string) {
    const { id, ...kitchenFields } = kitchen;
    return sendApiMutation<Kitchen>(id ? "PUT" : "POST", id ? `/api/users/me/kitchens/${id}` : "/api/users/me/kitchens", accessToken, kitchenFields);
}

export function deleteKitchen(kitchenId: number, accessToken: string) {
    return sendApiMutation<{ id: number }>("DELETE", `/api/users/me/kitchens/${kitchenId}`, accessToken);
}
