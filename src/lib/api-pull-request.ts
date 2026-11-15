import { request, authHeaders } from "./api";
import type { RecipeChanges, RecipeContent, RecipeId } from "./api-recipe";
import type { UserStats } from "./api-user";

export type PullRequestStatus = "open" | "merged" | "closed";

export const PULL_REQUEST_STATUS_LABEL: Record<PullRequestStatus, string> = {
    open: "返事待ち",
    merged: "取り込まれました",
    closed: "見送られました",
};

export type Proposer = {
    user_id: number;
    username: string;
    avatar_url: string | null;
    stats?: UserStats;
};

export type PullRequest = {
    id: number;
    target_recipe_id: RecipeId;
    source_recipe_id: RecipeId;
    title: string;
    content: string | null;
    status: PullRequestStatus;
    merged_commit_hash: string | null;
    created_at: string;
    merged_at: string | null;
    closed_at: string | null;
    proposer: Proposer;
    source_title: string | null;
    target_title: string | null;
};

export type PullRequestDetail = PullRequest & {
    before: RecipeContent;
    changes: RecipeChanges | null;
    source_head: string | null;
    permissions: { merge: boolean; close: boolean };
};

type Ok<T> = { ok: boolean; commit?: string | null; data: T };

export type MergeConflict = { table: string; count: number };

export function createPullRequest(forkRecipeId: RecipeId, input: { title: string; content?: string }, token: string) {
    return request<Ok<PullRequest>>(`/api/recipes/${forkRecipeId}/pull-request/create`, {
        method: "POST",
        headers: authHeaders(token),
        body: JSON.stringify(input),
    });
}

export function listPullRequests(recipeId: RecipeId, token?: string | null) {
    return request<Ok<PullRequest[]>>(`/api/recipes/${recipeId}/pull-requests`, { method: "GET", headers: authHeaders(token) });
}

export function getMyPullRequests(token: string) {
    return request<Ok<PullRequest[]>>("/api/recipes/pull-requests/mine", { method: "GET", headers: authHeaders(token) });
}

export function getReceivedPullRequests(token: string) {
    return request<Ok<PullRequest[]>>("/api/recipes/pull-requests/received", { method: "GET", headers: authHeaders(token) });
}

export function getPullRequest(pullRequestId: number, token?: string | null) {
    return request<Ok<PullRequestDetail>>(`/api/recipes/${pullRequestId}/pull-request`, {
        method: "GET",
        headers: authHeaders(token),
    });
}

export function mergePullRequest(pullRequestId: number, expectedHead: string | null, token: string) {
    return request<Ok<PullRequest>>(`/api/recipes/${pullRequestId}/pull-request/merge`, {
        method: "POST",
        headers: authHeaders(token),
        body: JSON.stringify({ expected_head: expectedHead }),
    });
}

export function closePullRequest(pullRequestId: number, token: string) {
    return request<Ok<PullRequest>>(`/api/recipes/${pullRequestId}/pull-request/close`, {
        method: "POST",
        headers: authHeaders(token),
    });
}
