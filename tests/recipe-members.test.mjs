import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, createTestStack, loadFromApp, mount, mountedProps, platform, React, serveApi } from "./support/app-harness.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const { AuthGate } = loadFromApp("components/user/AuthGate.tsx");
const VIEWER = { user_id: 9, username: "mika", avatar_url: null };
const OWNER = { user_id: 2, username: "ken", avatar_url: null };

async function openPublicRecipe({ member }) {
  const nutrition = { per_serving: true, salt: 0, sugar: 0, counted: [], unknown: [], unmeasured: [], guessed: [] };
  const requests = serveApi(({ method, path }) => {
    if (path === "/api/accounts/session") return { json: VIEWER };
    if (method === "DELETE") return { json: { data: { user_id: VIEWER.user_id } } };
    if (path.endsWith("/collaborators")) return { json: { data: { owner: OWNER, collaborators: [{ ...VIEWER, role: "viewer", created_at: "2026-12-01T00:00:00Z" }] } } };
    return { json: { data: {
      id: "r", title: "カレー", description: null, thumbnail: null, servings: 2, visibility: "public", owner: OWNER, permissions: { admin: false, push: false, pull: true, member },
      is_fork: false, parent_recipe_id: null, stars_count: 0, changes_count: 0, arrangements_count: 0, last_change: null, created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-01T00:00:00Z",
      tools: [], ingredients: [], steps: [], nutrition, variant: "original", parent: null, latest_commit: null, starred: false,
      arrangements: [], other_setup_recipes: [], serving_variants: [], pull_requests: [], open_pull_requests_count: 0, recent_commits: [], commits_count: 0,
    } } };
  });
  platform.router.replace = () => {};
  globalThis.confirm = () => true;
  const stack = createTestStack({ recipe: loadFromApp("app/tabs/recipe/[id]/index.tsx").default }, "recipe", { id: "r" });
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(AuthGate, null, React.createElement(stack.TestStack))));
  return { requests, app };
}

test("公開レシピの「見るだけ」のメンバーは、メンバーの一覧から抜けられる", async () => {
  const { requests, app } = await openPublicRecipe({ member: true });
  await act(() => buttonLabelled("メンバー")?.onPress());
  await act(() => buttonLabelled("抜ける")?.onPress());
  await app.unmount();
  assert.deepEqual(requests.filter(({ method }) => method === "DELETE").map(({ path }) => path), ["/api/recipes/r/collaborators/9"]);
});

test("メンバーでない人には、公開レシピのメンバーの一覧を出さない", async () => {
  const { app } = await openPublicRecipe({ member: false });
  const hasMembersButton = buttonLabelled("メンバー") !== undefined;
  await app.unmount();
  assert.equal(hasMembersButton, false);
});

test("「見るだけ」の人の行は薄いまま、「抜ける」だけは薄くしない", async () => {
  const { app } = await openPublicRecipe({ member: true });
  await act(() => buttonLabelled("メンバー").onPress());
  const labelsAndTextIn = (node) => (Array.isArray(node) ? node.flatMap(labelsAndTextIn) : node?.props ? [node.props.label, ...labelsAndTextIn(node.props.children)] : [node]);
  const dimmed = mountedProps("View").filter(({ style }) => platform.StyleSheet.flatten(style).opacity < 1).flatMap(({ children }) => labelsAndTextIn(children));
  await app.unmount();
  assert.deepEqual([VIEWER.username, "見るだけ", "抜ける"].map((text) => dimmed.includes(text)), [true, true, false]);
});
