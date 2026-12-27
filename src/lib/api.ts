import { Platform } from "react-native";

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://cookhub-api.unischool.jp";

export const usesCookieSession = Platform.OS === "web";

// Stands in for the access token on the web, where the real one is in an HttpOnly cookie and never sent as a header.
export const ACCESS_TOKEN_IN_COOKIE = "cookie-session";

export class ApiError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

let handleUnauthorizedResponse: (() => void) | null = null;

export function setUnauthorizedHandler(unauthorizedResponseHandler: (() => void) | null) {
    handleUnauthorizedResponse = unauthorizedResponseHandler;
}

export function httpStatusOfError(error: unknown): number | null {
    return error instanceof ApiError ? error.status : null;
}

// Why a request failed, as the server wrote it for people (or that it could not be reached).
// Screens write their own message for what failed and show this under it:
//   toast.error("アイコンを変更できませんでした。", { description: errorReason(error) })
export function errorReason(error: unknown): string | undefined {
    return error instanceof ApiError ? error.message : undefined;
}

export function bearerAuthHeaders(accessToken?: string | null): Record<string, string> {
    return accessToken && accessToken !== ACCESS_TOKEN_IN_COOKIE ? { Authorization: `Bearer ${accessToken}` } : {};
}

export async function sendApiRequest<T>(path: string, requestInit: RequestInit): Promise<T> {
    let response: Response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            ...requestInit,
            credentials: usesCookieSession ? "include" : "omit",
            headers: {
                "Content-Type": "application/json",
                ...(usesCookieSession ? { "X-CookHub-Client": "web" } : {}),
                ...requestInit.headers,
            },
        });
    } catch {
        throw new ApiError(0, "サーバーに接続できませんでした。");
    }

    const parsedResponseBody = await response.json().catch(() => null);

    if (!response.ok) {
        if (response.status === 401) handleUnauthorizedResponse?.();
        throw new ApiError(response.status, parsedResponseBody?.error ?? "リクエストに失敗しました。");
    }

    return parsedResponseBody as T;
}

export async function fetchApiData<T>(path: string, accessToken?: string | null): Promise<T> {
    const { data } = await sendApiRequest<{ data: T }>(path, { method: "GET", headers: bearerAuthHeaders(accessToken) });
    return data;
}

export async function sendApiMutation<T>(method: string, path: string, accessToken: string, requestBody?: unknown): Promise<T> {
    const { data } = await sendApiRequest<{ data: T }>(path, {
        method,
        headers: bearerAuthHeaders(accessToken),
        body: requestBody === undefined ? undefined : JSON.stringify(requestBody),
    });
    return data;
}
