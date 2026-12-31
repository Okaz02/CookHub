import { Platform } from "react-native";
import createClient from "openapi-fetch";
import type { HasMoreByList, OneList, paths, TotalsByList } from "./api-schema";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://cookhub-api.unischool.jp";

export const usesCookieSession = Platform.OS === "web";

// Stands in for the access token on the web, where the real one is in an HttpOnly cookie and never sent as a header.
export const ACCESS_TOKEN_IN_COOKIE = "cookie-session";

export const apiClient = createClient<paths>({
    baseUrl: API_BASE_URL,
    credentials: usesCookieSession ? "include" : "omit",
    headers: usesCookieSession ? { "X-CookHub-Client": "web" } : {},
});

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

// The message is written for people, by the server or by readApiAnswer, so it can be shown as it is.
export function errorReason(error: unknown): string | undefined {
    return error instanceof ApiError ? error.message : undefined;
}

export function bearerAuthHeaders(accessToken?: string | null): Record<string, string> {
    return accessToken && accessToken !== ACCESS_TOKEN_IN_COOKIE ? { Authorization: `Bearer ${accessToken}` } : {};
}

type ApiRequest<Answer> = Promise<{ data?: Answer; error?: { error: string }; response: Response }>;

export async function readApiAnswer<Answer>(request: ApiRequest<Answer>): Promise<Answer> {
    const handlerWhenSent = handleUnauthorizedResponse;
    const { data, error, response } = await request.catch(() => {
        throw new ApiError(0, "サーバーに接続できませんでした。");
    });
    if (data !== undefined) return data;
    const isSameSession = handlerWhenSent === handleUnauthorizedResponse;
    if (response.status === 401 && isSameSession) handleUnauthorizedResponse?.();
    // Written in English by the server's body parser, not by the API.
    if (response.status === 413) throw new ApiError(413, "送るデータが大きすぎます。写真や文章を小さくしてください。");
    throw new ApiError(response.status, error?.error ?? "リクエストに失敗しました。");
}

export async function readApiData<Data>(request: ApiRequest<{ data: Data }>): Promise<Data> {
    return (await readApiAnswer(request)).data;
}

export type ListRow = { id: string | number } | { sha: string } | { user_id: number };

export type ListRange<ListName extends string> = { list?: ListName; offset?: number; limit?: number };

export type ListParts<ListName extends string> = Record<ListName, ListRow[]> & { has_more: HasMoreByList; totals: TotalsByList };

export const totalOf = <ListName extends string>(parts: ListParts<ListName>, list: ListName): number => parts.totals[list] ?? parts[list].length;

export async function readApiLists<Lists>(request: ApiRequest<{ data: Lists | OneList; has_more?: HasMoreByList; totals?: TotalsByList }>) {
    const { data, has_more = {}, totals = {} } = await readApiAnswer(request);
    return { ...(data as Lists), has_more, totals };
}

export async function readApiRows<Row>(request: ApiRequest<{ data: Row[]; has_more?: boolean }>) {
    const { data, has_more = false } = await readApiAnswer(request);
    return { rows: data, has_more: { rows: has_more }, totals: {} };
}
