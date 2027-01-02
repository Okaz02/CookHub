import { createTestStack, loadFromApp, mount, React, serveApi } from "./app-harness.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const { AuthGate } = loadFromApp("components/user/AuthGate.tsx");

export const VIEWER = { user_id: 9, username: "mika", avatar_url: null };
export const OTHER_USER = { user_id: 2, username: "ken", avatar_url: null };

export const recipePage = (fields) => ({
  id: "r", title: "カレー", description: null, thumbnail: null, servings: 2, visibility: "public", owner: OTHER_USER, permissions: { admin: false, push: false, pull: true, member: false },
  is_fork: false, parent_recipe_id: null, stars_count: 0, changes_count: 0, arrangements_count: 0, last_change: null, created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-01T00:00:00Z",
  tools: [], ingredients: [], steps: [], nutrition: { per_serving: true, salt: 0, sugar: 0, counted: [], unknown: [], unmeasured: [], guessed: [] },
  variant: "original", parent: null, credits: [], latest_commit: null, starred: false,
  arrangements: [], other_setup_recipes: [], serving_variants: [], pull_requests: [], open_pull_requests_count: 0, pending_proposal: null, recent_commits: [], commits_count: 0, cooking_reports_count: 0, ...fields,
});

export const proposalDetail = (fields) => ({
  id: 1, title: "提案", content: null, status: "open", merged_commit_hash: null, created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-01T00:00:00Z", merged_at: null, closed_at: null,
  source_recipe_id: "s", target_recipe_id: "t", source_title: null, target_title: null, source_head: null, changes: null, nutrition: null, thread: [], permissions: { merge: false, close: false, comment: true },
  proposer: { ...OTHER_USER, stats: { recipes_count: 0, arrangements_count: 0, stars_received: 0, followers_count: 0, following_count: 0, proposals_merged: 0, proposals_closed: 0, proposals_open: 1, followed_by_viewer: false } }, ...fields,
});

export async function openRecipeScreen(answerFor, params = {}) {
  const requests = serveApi((request) => (request.path === "/api/accounts/session" ? { json: VIEWER } : answerFor(request)));
  const stack = createTestStack({ recipe: loadFromApp("app/tabs/(opened)/recipe/[id]/index.tsx").default }, "recipe", { id: "r", ...params });
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(AuthGate, null, React.createElement(stack.TestStack))));
  return { requests, app };
}
