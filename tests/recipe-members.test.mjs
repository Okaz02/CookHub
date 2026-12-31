import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, inputWithPlaceholder, mountedProps, platform } from "./support/app-harness.mjs";
import { openRecipeScreen, OTHER_USER, recipePage, VIEWER } from "./support/recipe-screen.mjs";

function openPublicRecipe({ member }) {
  platform.router.replace = () => {};
  globalThis.confirm = () => true;
  return openRecipeScreen(({ method, path }) => {
    if (method === "DELETE") return { json: { data: { user_id: VIEWER.user_id } } };
    if (path.endsWith("/collaborators")) return { json: { data: { owner: OTHER_USER, collaborators: [{ ...VIEWER, role: "viewer", created_at: "2026-12-01T00:00:00Z" }], followed_users: [] } } };
    return { json: { data: recipePage({ permissions: { admin: false, push: false, pull: true, member } }) } };
  });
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
  const dimmed = [...mountedProps("View"), ...mountedProps("Text")].filter(({ style }) => platform.StyleSheet.flatten(style).opacity < 1).flatMap(({ children }) => labelsAndTextIn(children));
  await app.unmount();
  assert.deepEqual([VIEWER.username, "見るだけ", "抜ける"].map((text) => dimmed.includes(text)), [true, true, false]);
});

test("オーナーには、メンバーと一緒に届いたフォロー中の人を、追加する候補に出す", async () => {
  const { requests, app } = await openRecipeScreen(({ method, path }) => {
    if (method === "POST") return { status: 201, json: { data: { ...OTHER_USER, role: "editor", created_at: "2026-12-01T00:00:00Z" } } };
    if (path.endsWith("/collaborators")) return { json: { data: { owner: VIEWER, collaborators: [], followed_users: [OTHER_USER] } } };
    return { json: { data: recipePage({ owner: VIEWER, permissions: { admin: true, push: true, pull: true, member: true } }) } };
  });
  const beforeOpening = requests.length;
  await act(() => buttonLabelled("メンバー").onPress());
  await act(() => buttonLabelled("ken").onPress());
  const isStillSuggested = buttonLabelled("ken") !== undefined && buttonLabelled("kenさんを外す") === undefined;
  await app.unmount();
  assert.deepEqual(requests.slice(beforeOpening).map(({ method, path, body }) => [method, path, body]), [
    ["GET", "/api/recipes/r/collaborators", undefined],
    ["POST", "/api/recipes/r/collaborators", { username: "ken", role: "editor" }],
  ]);
  assert.equal(isStillSuggested, false);
});

test("見つけた人を二度押ししても、押したあとに並び直した別の人は追加しない", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const FOUND_USER = { user_id: 3, username: "aya", avatar_url: null };
  let answerAddition = null;
  const { requests, app } = await openRecipeScreen(async ({ method, path, body }) => {
    if (method === "POST") {
      await new Promise((resolve) => { answerAddition = resolve; });
      return { status: 201, json: { data: { ...FOUND_USER, role: body.role, created_at: "2026-12-01T00:00:00Z" } } };
    }
    if (path === "/api/users") return { json: { data: [FOUND_USER] } };
    if (path.endsWith("/collaborators")) return { json: { data: { owner: VIEWER, collaborators: [], followed_users: [OTHER_USER] } } };
    return { json: { data: recipePage({ owner: VIEWER, permissions: { admin: true, push: true, pull: true, member: true } }) } };
  });
  await act(() => buttonLabelled("メンバー").onPress());
  await act(() => inputWithPlaceholder("ユーザー名で探す").onChangeText("ay"));
  await act(() => t.mock.timers.tick(250));
  const addedNames = () => requests.filter(({ method }) => method === "POST").map(({ body }) => body.username);
  await act(() => void buttonLabelled("aya").onPress());
  await act(() => void buttonLabelled("ken").onPress());
  await act(() => answerAddition());
  await act(() => void buttonLabelled("ken").onPress());
  const addedByDoubleTap = addedNames();
  await act(() => t.mock.timers.tick(500));
  await act(() => void buttonLabelled("ken").onPress());
  const addedLater = addedNames();
  await app.unmount();
  assert.deepEqual([addedByDoubleTap, addedLater], [["aya"], ["aya", "ken"]]);
});

test("名前を入力すると、止まってから1回だけ探し、探せなかったときは理由を出す", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  platform.toasts.length = 0;
  const { requests, app } = await openRecipeScreen(({ path, searchParams }) => {
    if (path === "/api/users") return searchParams.get("q") === "ke" ? { json: { data: [OTHER_USER] } } : { status: 500, json: { error: "サーバーで問題が起きました" } };
    if (path.endsWith("/collaborators")) return { json: { data: { owner: VIEWER, collaborators: [], followed_users: [] } } };
    return { json: { data: recipePage({ owner: VIEWER, permissions: { admin: true, push: true, pull: true, member: true } }) } };
  });
  await act(() => buttonLabelled("メンバー").onPress());
  const type = (name) => act(() => inputWithPlaceholder("ユーザー名で探す").onChangeText(name));
  const waitForSearch = () => act(() => t.mock.timers.tick(250));
  await type("k");
  await type("ke");
  await waitForSearch();
  const isFound = buttonLabelled("ken") !== undefined;
  await type("kex");
  await waitForSearch();
  const isStillShown = buttonLabelled("ken") !== undefined;
  await app.unmount();
  assert.deepEqual(requests.filter(({ path }) => path === "/api/users").map(({ searchParams }) => searchParams.get("q")), ["ke", "kex"]);
  assert.deepEqual([isFound, isStillShown], [true, false]);
  assert.deepEqual(platform.toasts, [{ kind: "error", message: "ユーザーを検索できませんでした。", description: "サーバーで問題が起きました" }]);
});
