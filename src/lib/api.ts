import { Platform } from "react-native";

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://cookhub-api.unischool.jp";

export const usesCookieSession = Platform.OS === "web";

export const COOKIE_SESSION_TOKEN = "cookie-session";

export class ApiError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
    onUnauthorized = handler;
}

export function errorStatus(error: unknown): number | null {
    return error instanceof ApiError ? error.status : null;
}

// A message per HTTP status, plus the one for everything else (network errors included).
// A function gets the error, for messages that quote what the server said.
export type ErrorMessages = {
    [status: number]: string | ((error: ApiError) => string);
    default: string;
};

export function apiErrorMessage(error: unknown, messages: ErrorMessages): string {
    const message = error instanceof ApiError ? messages[error.status] : undefined;
    if (message === undefined) return messages.default;
    return typeof message === "function" ? message(error as ApiError) : message;
}

export function authHeaders(token?: string | null): Record<string, string> {
    return token && token !== COOKIE_SESSION_TOKEN ? { Authorization: `Bearer ${token}` } : {};
}

export async function request<T>(path: string, options: RequestInit): Promise<T> {
    let response: Response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            ...options,
            credentials: usesCookieSession ? "include" : "omit",
            headers: {
                "Content-Type": "application/json",
                ...(usesCookieSession ? { "X-CookHub-Client": "web" } : {}),
                ...options.headers,
            },
        });
    } catch {
        throw new ApiError(0, "サーバーに接続できませんでした。");
    }

    const body = await response.json().catch(() => null);

    if (!response.ok) {
        if (response.status === 401) onUnauthorized?.();
        throw new ApiError(response.status, body?.error ?? "リクエストに失敗しました。");
    }

    return body as T;
}
