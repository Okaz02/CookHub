import { fetchApiData, sendApiMutation } from "./api";
import type { Commit, Nutrition, Owner, RecipeChanges, RecipeContent, RecipeId } from "./api-recipe";
import type { UserStats } from "./api-user";

type PullRequestStatus = "open" | "merged" | "closed";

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
    source_recipe_id: RecipeId | null;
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

type PullRequestDetail = PullRequest & {
    before: RecipeContent;
    changes: RecipeChanges | null;
    nutrition: { before: Nutrition; after: Nutrition; delta: { salt: number; sugar: number } } | null;
    source_head: string | null;
    thread: ProposalThreadEntry[];
    permissions: { merge: boolean; close: boolean; comment: boolean };
};

type PullRequestComment = { id: number; body: string; created_at: string; author: Owner };

// Comments and the proposer's later edits, oldest first.
type ProposalThreadEntry =
    | { kind: "comment"; occurred_at: string; comment: PullRequestComment }
    | { kind: "update"; occurred_at: string; commit: Commit };

export function createPullRequest(forkRecipeId: RecipeId, pullRequestDraft: { title: string; content?: string }, accessToken: string) {
    return sendApiMutation<PullRequest>("POST", `/api/recipes/${forkRecipeId}/pull-request/create`, accessToken, pullRequestDraft);
}

export function fetchSentPullRequests(accessToken: string) {
    return fetchApiData<PullRequest[]>("/api/recipes/pull-requests/mine", accessToken);
}

export function fetchPullRequestDetail(pullRequestId: number, accessToken?: string | null) {
    return fetchApiData<PullRequestDetail>(`/api/recipes/${pullRequestId}/pull-request`, accessToken);
}

export function mergePullRequest(pullRequestId: number, expectedHeadCommitHash: string | null, accessToken: string) {
    return sendApiMutation<PullRequest>("POST", `/api/recipes/${pullRequestId}/pull-request/merge`, accessToken, { expected_head: expectedHeadCommitHash });
}

export function closePullRequest(pullRequestId: number, accessToken: string) {
    return sendApiMutation<PullRequest>("POST", `/api/recipes/${pullRequestId}/pull-request/close`, accessToken);
}

export function postPullRequestComment(pullRequestId: number, commentBody: string, accessToken: string) {
    return sendApiMutation<PullRequestComment>("POST", `/api/recipes/${pullRequestId}/pull-request/comments`, accessToken, { body: commentBody });
}
