import { Platform } from "react-native";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://cookhub-api.unischool.jp";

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

// The message is written for people, by the server or by sendApiRequest, so it can be shown as it is.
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
        // Written in English by the server's body parser, not by the API.
        if (response.status === 413) throw new ApiError(413, "送るデータが大きすぎます。写真や文章を小さくしてください。");
        throw new ApiError(response.status, parsedResponseBody?.error ?? "リクエストに失敗しました。");
    }

    return parsedResponseBody as T;
}

export async function fetchApiData<T>(path: string, accessToken?: string | null): Promise<T> {
    const { data } = await sendApiRequest<{ data: T }>(path, { method: "GET", headers: bearerAuthHeaders(accessToken) });
    return data;
}

export type ListRow = { id: string | number } | { sha: string } | { user_id: number };

export type ListName<T> = { [Name in keyof T]: T[Name] extends ListRow[] ? Name : never }[keyof T] & string;

export type ListRange = { list?: string; offset?: number; limit?: number };

export type ListParts = { has_more: Record<string, boolean>; totals: Record<string, number> };

export const totalOf = <T extends ListParts>(data: T, list: ListName<T>): number => data.totals[list] ?? (data[list] as ListRow[]).length;

function withListRange(path: string, range: ListRange): string {
    const query = new URLSearchParams(Object.entries(range).map(([name, value]) => [name, String(value)])).toString();
    return query ? `${path}${path.includes("?") ? "&" : "?"}${query}` : path;
}

export async function fetchApiLists<T>(path: string, range: ListRange, accessToken?: string | null): Promise<T & ListParts> {
    const { data, has_more = {}, totals = {} } = await sendApiRequest<{ data: T } & Partial<ListParts>>(withListRange(path, range), {
        method: "GET",
        headers: bearerAuthHeaders(accessToken),
    });
    return { ...data, has_more, totals };
}

export async function fetchApiRows<T>(path: string, { list: _onlyList, ...range }: ListRange, accessToken?: string | null): Promise<{ rows: T[] } & ListParts> {
    const { data, has_more = false } = await sendApiRequest<{ data: T[]; has_more?: boolean }>(withListRange(path, range), {
        method: "GET",
        headers: bearerAuthHeaders(accessToken),
    });
    return { rows: data, has_more: { rows: has_more }, totals: {} };
}

export async function sendApiMutation<T>(method: string, path: string, accessToken: string, requestBody?: unknown): Promise<T> {
    const { data } = await sendApiRequest<{ data: T }>(path, {
        method,
        headers: bearerAuthHeaders(accessToken),
        body: requestBody === undefined ? undefined : JSON.stringify(requestBody),
    });
    return data;
}
