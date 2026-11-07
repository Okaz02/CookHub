import { request, authHeaders } from "./api"
import type { Owner, RecipeContent } from "./api-recipe"

export type PullRequestStatus = "open" | "merged" | "closed";

export const PULL_REQUEST_STATUS_LABEL: Record<PullRequestStatus, string> = {
    open: "返事待ち",
    merged: "取り込まれました",
    closed: "見送られました",
};

export type PullRequest = {
    id: number;
    target_recipe_id: number;
    source_recipe_id: number;
    user_id: number;
    title: string;
    content: string | null;
    status: PullRequestStatus;
    merged_commit_hash: string | null;
    created_at: string;
    updated_at: string;
    merged_at: string | null;
    closed_at: string | null;
    proposer: Owner;
    source_title: string | null;
    target_title: string | null;
};

export type PullRequestDetail = PullRequest & {
    before: RecipeContent;
    after: RecipeContent;
    after_digest: string;
    permissions: {
        merge: boolean;
        close: boolean;
    };
};

export type PullRequestResponse = {
    ok: boolean;
    commit?: string | null;
    data: PullRequest;
};

export type PullRequestsResponse = {
    ok: boolean;
    data: PullRequest[];
};

export type PullRequestDetailResponse = {
    ok: boolean;
    data: PullRequestDetail;
};

export type CreatePullRequestInput = {
    title: string;
    content?: string;
    commit_message?: string;
};

export async function createPullRequest(
    forkRecipeId: number,
    input: CreatePullRequestInput,
    token: string
): Promise<PullRequestResponse> {
    return request<PullRequestResponse>(`/api/recipes/${forkRecipeId}/pull-request/create`, {
        method: "POST",
        headers: authHeaders(token),
        body: JSON.stringify(input),
    });
}

export async function listPullRequests(recipeId: number, token?: string | null): Promise<PullRequestsResponse> {
    return request<PullRequestsResponse>(`/api/recipes/${recipeId}/pull-requests`, {
        method: "GET",
        headers: authHeaders(token),
    });
}

export async function getMyPullRequests(token: string): Promise<PullRequestsResponse> {
    return request<PullRequestsResponse>("/api/recipes/pull-requests/mine", {
        method: "GET",
        headers: authHeaders(token),
    });
}

export async function getPullRequest(pullRequestId: number, token?: string | null): Promise<PullRequestDetailResponse> {
    return request<PullRequestDetailResponse>(`/api/recipes/${pullRequestId}/pull-request`, {
        method: "GET",
        headers: authHeaders(token),
    });
}

export async function mergePullRequest(
    pullRequestId: number,
    expectedDigest: string,
    token: string
): Promise<PullRequestResponse> {
    return request<PullRequestResponse>(`/api/recipes/${pullRequestId}/pull-request/merge`, {
        method: "POST",
        headers: authHeaders(token),
        body: JSON.stringify({ expected_digest: expectedDigest }),
    });
}

export async function closePullRequest(pullRequestId: number, token: string): Promise<PullRequestResponse> {
    return request<PullRequestResponse>(`/api/recipes/${pullRequestId}/pull-request/close`, {
        method: "POST",
        headers: authHeaders(token),
    });
}
