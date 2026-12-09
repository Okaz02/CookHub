import { API_BASE_URL, ApiError, bearerAuthHeaders, sendApiRequest, usesCookieSession } from "./api";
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

type ApiOkResponse<T> = { ok: boolean; data: T };

const userApiPath = (username: string) => `/api/users/${encodeURIComponent(username)}`;

export function fetchUserPage(username: string, accessToken?: string | null) {
    return sendApiRequest<ApiOkResponse<UserPage>>(userApiPath(username), { method: "GET", headers: bearerAuthHeaders(accessToken) });
}

export function fetchOwnPage(accessToken: string) {
    return sendApiRequest<ApiOkResponse<OwnPage>>("/api/users/me", { method: "GET", headers: bearerAuthHeaders(accessToken) });
}

export function searchUsers(query: string) {
    return sendApiRequest<ApiOkResponse<UserSummary[]>>(
        `/api/users?q=${encodeURIComponent(query)}`,
        { method: "GET" }
    );
}

// Your own list includes your private recipes when the access token is yours.
export function fetchUserRecipesByStars(username: string, accessToken?: string | null) {
    return sendApiRequest<ApiOkResponse<Recipe[]>>(`${userApiPath(username)}/recipes?sort=stars`, { method: "GET", headers: bearerAuthHeaders(accessToken) });
}

export function followOrUnfollowUser(username: string, shouldFollow: boolean, accessToken: string) {
    return sendApiRequest<ApiOkResponse<{ following: boolean }>>(`${userApiPath(username)}/follow`, {
        method: shouldFollow ? "POST" : "DELETE",
        headers: bearerAuthHeaders(accessToken),
    });
}

export function fetchFollowers(username: string) {
    return sendApiRequest<ApiOkResponse<UserSummary[]>>(`${userApiPath(username)}/followers`, { method: "GET" });
}

export function fetchFollowedUsers(username: string) {
    return sendApiRequest<ApiOkResponse<UserSummary[]>>(`${userApiPath(username)}/following`, { method: "GET" });
}

export function updateProfile(profileChanges: { avatar_url?: string | null; bio?: string | null }, accessToken: string) {
    return sendApiRequest<ApiOkResponse<Account>>("/api/users/me", {
        method: "PATCH",
        headers: bearerAuthHeaders(accessToken),
        body: JSON.stringify(profileChanges),
    });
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
    return sendApiRequest<ApiOkResponse<Kitchen[]>>("/api/users/me/kitchens", { method: "GET", headers: bearerAuthHeaders(accessToken) });
}

export function saveKitchen(kitchen: KitchenInput & { id?: number }, accessToken: string) {
    const { id, ...kitchenFields } = kitchen;
    return sendApiRequest<ApiOkResponse<Kitchen>>(id ? `/api/users/me/kitchens/${id}` : "/api/users/me/kitchens", {
        method: id ? "PUT" : "POST",
        headers: bearerAuthHeaders(accessToken),
        body: JSON.stringify(kitchenFields),
    });
}

export function deleteKitchen(kitchenId: number, accessToken: string) {
    return sendApiRequest<ApiOkResponse<{ id: number }>>(`/api/users/me/kitchens/${kitchenId}`, { method: "DELETE", headers: bearerAuthHeaders(accessToken) });
}
