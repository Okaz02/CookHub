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

let handleUnauthorizedResponse: (() => void) | null = null;

export function setUnauthorizedHandler(unauthorizedResponseHandler: (() => void) | null) {
    handleUnauthorizedResponse = unauthorizedResponseHandler;
}

export function httpStatusOfError(error: unknown): number | null {
    return error instanceof ApiError ? error.status : null;
}

// A message per HTTP status, plus the one for everything else (network errors included).
// A function gets the error, for messages that quote what the server said.
export type ErrorMessagesByHttpStatus = {
    [status: number]: string | ((error: ApiError) => string);
    default: string;
};

export function apiErrorMessage(error: unknown, messagesByHttpStatus: ErrorMessagesByHttpStatus): string {
    const messageForStatus = error instanceof ApiError ? messagesByHttpStatus[error.status] : undefined;
    if (messageForStatus === undefined) return messagesByHttpStatus.default;
    return typeof messageForStatus === "function" ? messageForStatus(error as ApiError) : messageForStatus;
}

export function bearerAuthHeaders(token?: string | null): Record<string, string> {
    return token && token !== COOKIE_SESSION_TOKEN ? { Authorization: `Bearer ${token}` } : {};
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
