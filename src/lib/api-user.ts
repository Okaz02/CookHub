import { Platform } from "react-native";
import { bearerAuthHeaders, fetchApiData, fetchApiLists, fetchApiRows, sendApiMutation, sendApiRequest, type ListRange } from "./api";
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

type UserPage = UserProfile & { original_recipes: Recipe[]; arrangements: Recipe[] };

type OwnPage = UserPage & { received_pull_requests: PullRequest[]; sent_pull_requests: PullRequest[] };

const userApiPath = (username: string) => `/api/users/${encodeURIComponent(username)}`;

export function fetchUserPage(username: string, range: ListRange, accessToken?: string | null) {
    return fetchApiLists<UserPage>(userApiPath(username), range, accessToken);
}

export function fetchOwnPage(range: ListRange, accessToken: string) {
    return fetchApiLists<OwnPage>("/api/users/me", range, accessToken);
}

export function searchUsers(query: string, accessToken?: string | null) {
    return fetchApiData<UserSummary[]>(`/api/users?q=${encodeURIComponent(query)}`, accessToken);
}

// Your own list includes your private recipes when the access token is yours.
export function fetchUserRecipesByStars(username: string, range: ListRange, accessToken?: string | null) {
    return fetchApiRows<Recipe>(`${userApiPath(username)}/recipes?sort=stars`, range, accessToken);
}

export function followOrUnfollowUser(username: string, shouldFollow: boolean, accessToken: string) {
    return sendApiMutation<{ following: boolean }>(shouldFollow ? "POST" : "DELETE", `${userApiPath(username)}/follow`, accessToken);
}

export function fetchFollowers(username: string, range: ListRange, accessToken?: string | null) {
    return fetchApiRows<UserSummary>(`${userApiPath(username)}/followers`, range, accessToken);
}

export function fetchFollowedUsers(username: string, range: ListRange, accessToken?: string | null) {
    return fetchApiRows<UserSummary>(`${userApiPath(username)}/following`, range, accessToken);
}

export function updateProfile(profileChanges: { avatar_url?: string | null; bio?: string | null }, accessToken: string) {
    return sendApiMutation<Account>("PATCH", "/api/users/me", accessToken, profileChanges);
}

const LARGEST_IMAGE_SIZE = {
    icon: { width: 256, height: 256 },
    photo: { width: 1600, height: 1200 },
};

// The phone's picker crops and compresses the photo itself; the browser's hands over the original file.
async function cropImageInBrowser(imageBlob: Blob, { width, height }: { width: number; height: number }): Promise<Blob> {
    const bitmap = await createImageBitmap(imageBlob).catch(() => null);
    if (!bitmap || imageBlob.type === "image/gif") return imageBlob;
    const cropScale = Math.min(bitmap.width / width, bitmap.height / height);
    const cropWidth = width * cropScale;
    const cropHeight = height * cropScale;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(Math.min(width, cropWidth));
    canvas.height = Math.round(Math.min(height, cropHeight));
    const drawing = canvas.getContext("2d")!;
    drawing.imageSmoothingQuality = "high";
    drawing.drawImage(bitmap, (bitmap.width - cropWidth) / 2, (bitmap.height - cropHeight) / 2, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve) => canvas.toBlob((croppedBlob) => resolve(croppedBlob ?? imageBlob), imageBlob.type, 0.8));
}

export async function uploadImage(localImageUri: string, use: keyof typeof LARGEST_IMAGE_SIZE, accessToken: string): Promise<string> {
    const pickedImageBlob = await (await fetch(localImageUri)).blob();
    const imageBlob = Platform.OS === "web" ? await cropImageInBrowser(pickedImageBlob, LARGEST_IMAGE_SIZE[use]) : pickedImageBlob;
    const { data } = await sendApiRequest<{ data: { url: string } }>(`/api/uploads/images?use=${use}`, {
        method: "POST",
        headers: { "Content-Type": imageBlob.type || "application/octet-stream", ...bearerAuthHeaders(accessToken) },
        body: imageBlob,
    });
    return data.url;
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
    if (id === undefined) return sendApiMutation<Kitchen>("POST", "/api/users/me/kitchens", accessToken, kitchenFields);
    return sendApiMutation<Kitchen>("PUT", `/api/users/me/kitchens/${id}`, accessToken, kitchenFields);
}

export function deleteKitchen(kitchenId: number, accessToken: string) {
    return sendApiMutation<{ id: number }>("DELETE", `/api/users/me/kitchens/${kitchenId}`, accessToken);
}
