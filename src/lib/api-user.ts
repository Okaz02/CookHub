import { Platform } from "react-native";
import { apiClient, bearerAuthHeaders, readApiData, readApiLists, readApiRows, type ListRange } from "./api";
import type { Kitchen, NotificationList, OwnPageList, UserPageList } from "./api-schema";

export function fetchUserPage(username: string, range: ListRange<UserPageList>, accessToken?: string | null) {
    return readApiLists(apiClient.GET("/api/users/{username}", { params: { path: { username }, query: range }, headers: bearerAuthHeaders(accessToken) }));
}

export function fetchOwnPage(range: ListRange<OwnPageList>, accessToken: string) {
    return readApiLists(apiClient.GET("/api/users/me", { params: { query: range }, headers: bearerAuthHeaders(accessToken) }));
}

export function fetchNotifications(range: ListRange<NotificationList>, accessToken: string) {
    return readApiLists(apiClient.GET("/api/users/me/notifications", { params: { query: range }, headers: bearerAuthHeaders(accessToken) }));
}

export function fetchNewNotificationCount(accessToken: string) {
    return readApiData(apiClient.GET("/api/users/me/notifications/count", { headers: bearerAuthHeaders(accessToken) }));
}

export function searchUsers(searchText: string, accessToken?: string | null) {
    return readApiData(apiClient.GET("/api/users", { params: { query: { q: searchText } }, headers: bearerAuthHeaders(accessToken) }));
}

// Your own list includes your private recipes when the access token is yours.
export function fetchUserRecipesByStars(username: string, { offset, limit }: ListRange<"rows">, accessToken?: string | null) {
    return readApiRows(
        apiClient.GET("/api/users/{username}/recipes", { params: { path: { username }, query: { sort: "stars", offset, limit } }, headers: bearerAuthHeaders(accessToken) })
    );
}

export function followOrUnfollowUser(username: string, shouldFollow: boolean, accessToken: string) {
    return readApiData(apiClient.request(shouldFollow ? "post" : "delete", "/api/users/{username}/follow", { params: { path: { username } }, headers: bearerAuthHeaders(accessToken) }));
}

export function fetchFollowers(username: string, { offset, limit }: ListRange<"rows">, accessToken?: string | null) {
    return readApiRows(apiClient.GET("/api/users/{username}/followers", { params: { path: { username }, query: { offset, limit } }, headers: bearerAuthHeaders(accessToken) }));
}

export function fetchFollowedUsers(username: string, { offset, limit }: ListRange<"rows">, accessToken?: string | null) {
    return readApiRows(apiClient.GET("/api/users/{username}/following", { params: { path: { username }, query: { offset, limit } }, headers: bearerAuthHeaders(accessToken) }));
}

export function updateProfile(profileChanges: { avatar_url?: string | null; bio?: string | null }, accessToken: string) {
    return readApiData(apiClient.PATCH("/api/users/me", { body: profileChanges, headers: bearerAuthHeaders(accessToken) }));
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
    const { url } = await readApiData(
        apiClient.POST("/api/uploads/images", {
            params: { query: { use } },
            headers: { "Content-Type": imageBlob.type || "application/octet-stream", ...bearerAuthHeaders(accessToken) },
            body: imageBlob,
            bodySerializer: () => imageBlob,
        })
    );
    return url;
}

export type KitchenInput = Omit<Kitchen, "id">;

export function fetchMyKitchens(accessToken: string) {
    return readApiData(apiClient.GET("/api/users/me/kitchens", { headers: bearerAuthHeaders(accessToken) }));
}

export function saveKitchen({ id, ...kitchenInput }: KitchenInput & { id?: number }, accessToken: string) {
    const kitchenRequest = { body: kitchenInput, headers: bearerAuthHeaders(accessToken) };
    return readApiData(
        id === undefined
            ? apiClient.POST("/api/users/me/kitchens", kitchenRequest)
            : apiClient.PUT("/api/users/me/kitchens/{kitchenId}", { ...kitchenRequest, params: { path: { kitchenId: id } } })
    );
}

export function deleteKitchen(kitchenId: number, accessToken: string) {
    return readApiData(apiClient.DELETE("/api/users/me/kitchens/{kitchenId}", { params: { path: { kitchenId } }, headers: bearerAuthHeaders(accessToken) }));
}
