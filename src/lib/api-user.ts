import { API_BASE_URL, ApiError, bearerAuthHeaders, sendApiRequest, usesCookieSession } from "./api";
import type { Account } from "./api-login";
import type { Recipe } from "./api-recipe";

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

type Ok<T> = { ok: boolean; data: T };

const userPath = (username: string) => `/api/users/${encodeURIComponent(username)}`;

export function getUserProfile(username: string, token?: string | null) {
    return sendApiRequest<Ok<UserProfile>>(userPath(username), { method: "GET", headers: bearerAuthHeaders(token) });
}

export function searchUsers(query: string) {
    return sendApiRequest<Ok<UserSummary[]>>(
        `/api/users?q=${encodeURIComponent(query)}`,
        { method: "GET" }
    );
}

export function getUserRecipes(username: string, token?: string | null) {
    return sendApiRequest<Ok<Recipe[]>>(`${userPath(username)}/recipes`, { method: "GET", headers: bearerAuthHeaders(token) });
}

export function setFollowing(username: string, following: boolean, token: string) {
    return sendApiRequest<Ok<{ following: boolean }>>(`${userPath(username)}/follow`, {
        method: following ? "POST" : "DELETE",
        headers: bearerAuthHeaders(token),
    });
}

export function getFollowers(username: string) {
    return sendApiRequest<Ok<UserSummary[]>>(`${userPath(username)}/followers`, { method: "GET" });
}

export function getFollowing(username: string) {
    return sendApiRequest<Ok<UserSummary[]>>(`${userPath(username)}/following`, { method: "GET" });
}

export function updateProfile(fields: { avatar_url?: string | null; bio?: string | null }, token: string) {
    return sendApiRequest<Ok<Account>>("/api/users/me", {
        method: "PATCH",
        headers: bearerAuthHeaders(token),
        body: JSON.stringify(fields),
    });
}

export async function uploadImage(uri: string, token: string): Promise<string> {
    const image = await (await fetch(uri)).blob();
    let response: Response;
    try {
        response = await fetch(`${API_BASE_URL}/api/uploads/images`, {
            method: "POST",
            credentials: usesCookieSession ? "include" : "omit",
            headers: {
                "Content-Type": image.type || "application/octet-stream",
                ...(usesCookieSession ? { "X-CookHub-Client": "web" } : {}),
                ...bearerAuthHeaders(token),
            },
            body: image,
        });
    } catch {
        throw new ApiError(0, "サーバーに接続できませんでした。");
    }
    const body = await response.json().catch(() => null);
    if (!response.ok) {
        throw new ApiError(response.status, body?.error ?? "画像のアップロードに失敗しました。");
    }
    return body.data.url;
}

export type Kitchen = {
    id: number;
    name: string;
    servings: number | null;
    tools: string[];
};

export type KitchenInput = Omit<Kitchen, "id">;

export function getKitchens(token: string) {
    return sendApiRequest<Ok<Kitchen[]>>("/api/users/me/kitchens", { method: "GET", headers: bearerAuthHeaders(token) });
}

export function saveKitchen(kitchen: KitchenInput & { id?: number }, token: string) {
    const { id, ...body } = kitchen;
    return sendApiRequest<Ok<Kitchen>>(id ? `/api/users/me/kitchens/${id}` : "/api/users/me/kitchens", {
        method: id ? "PUT" : "POST",
        headers: bearerAuthHeaders(token),
        body: JSON.stringify(body),
    });
}

export function deleteKitchen(id: number, token: string) {
    return sendApiRequest<Ok<{ id: number }>>(`/api/users/me/kitchens/${id}`, { method: "DELETE", headers: bearerAuthHeaders(token) });
}
