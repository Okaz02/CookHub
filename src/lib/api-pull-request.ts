import { apiClient, bearerAuthHeaders, readApiData } from "./api";
import type { PullRequest } from "./api-schema";

export const PULL_REQUEST_STATUS_LABEL: Record<PullRequest["status"], string> = {
    open: "返事待ち",
    merged: "取り込まれました",
    closed: "見送られました",
};

export function createPullRequest(forkRecipeId: string, pullRequestDraft: { title: string; content?: string }, accessToken: string) {
    return readApiData(
        apiClient.POST("/api/recipes/{id}/pull-request/create", { params: { path: { id: forkRecipeId } }, body: pullRequestDraft, headers: bearerAuthHeaders(accessToken) })
    );
}

export function fetchPullRequestDetail(pullRequestId: number, accessToken?: string | null) {
    return readApiData(apiClient.GET("/api/recipes/{pullRequestId}/pull-request", { params: { path: { pullRequestId } }, headers: bearerAuthHeaders(accessToken) }));
}

export function mergePullRequest(pullRequestId: number, expectedHeadCommitHash: string, accessToken: string) {
    return readApiData(
        apiClient.POST("/api/recipes/{pullRequestId}/pull-request/merge", {
            params: { path: { pullRequestId } },
            body: { expected_head: expectedHeadCommitHash },
            headers: bearerAuthHeaders(accessToken),
        })
    );
}

export function closePullRequest(pullRequestId: number, accessToken: string) {
    return readApiData(apiClient.POST("/api/recipes/{pullRequestId}/pull-request/close", { params: { path: { pullRequestId } }, headers: bearerAuthHeaders(accessToken) }));
}

export function postPullRequestComment(pullRequestId: number, commentBody: string, accessToken: string) {
    return readApiData(
        apiClient.POST("/api/recipes/{pullRequestId}/pull-request/comments", {
            params: { path: { pullRequestId } },
            body: { body: commentBody },
            headers: bearerAuthHeaders(accessToken),
        })
    );
}
