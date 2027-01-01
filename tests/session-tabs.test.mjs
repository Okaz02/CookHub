import test from "node:test";
import assert from "node:assert/strict";
import { act, loadFromApp, mount, mountedProps, platform, React, serveApi } from "./support/app-harness.mjs";

const { AuthProvider, useAuth } = loadFromApp("context/AuthContext.tsx");
const { AuthGate } = loadFromApp("components/user/AuthGate.tsx");
const PostList = loadFromApp("app/tabs/post/index.tsx").default;
const ACCOUNTS = { mika: { user_id: 1, username: "mika", avatar_url: null }, ken: { user_id: 2, username: "ken", avatar_url: null } };
const PRIVATE_TITLES = { mika: "mikaの秘伝のたれ", ken: "kenの秘伝のたれ" };

// The browser's cookie is shared by both tabs.
function serveSharedSession(initialUsername) {
  let cookieOwner = initialUsername;
  serveApi(({ path, body }) => {
    if (path === "/api/accounts/login") cookieOwner = body.username;
    if (path === "/api/accounts/logout") cookieOwner = null;
    if (path === "/api/accounts/logout") return { json: { ok: true } };
    if (!cookieOwner) return { status: 401, json: { error: "ログインしてください。" } };
    if (path !== "/api/recipes/mine") return { json: ACCOUNTS[cookieOwner] };
    const owner = ACCOUNTS[cookieOwner];
    const privateRecipe = { id: `${cookieOwner}-1`, title: PRIVATE_TITLES[cookieOwner], visibility: "private", owner, thumbnail: null, servings: 2, stars_count: 0, updated_at: "2026-12-01T00:00:00Z" };
    return { json: { data: { public_recipes: [], private_recipes: [privateRecipe], shared_recipes: [] } } };
  });
}

async function openTab() {
  const tab = {};
  function CaptureAuth() {
    tab.auth = useAuth();
    return null;
  }
  const page = await mount(React.createElement(AuthProvider, null, React.createElement(CaptureAuth), React.createElement(AuthGate, null, React.createElement(PostList))));
  return Object.assign(tab, page);
}

const shownTexts = () => mountedProps("Text").map((props) => props.children).flat(Infinity);
const countShown = (text) => shownTexts().filter((shownText) => shownText === text).length;

test("片方のタブでログアウトすると、もう片方のタブの非公開レシピも消える", async () => {
  serveSharedSession("mika");
  const [firstTab, secondTab] = [await openTab(), await openTab()];
  assert.equal(countShown(PRIVATE_TITLES.mika), 2);
  await act(() => firstTab.auth.signOut());
  await act();
  const result = { shown: countShown(PRIVATE_TITLES.mika), status: secondTab.auth.status };
  await firstTab.unmount();
  await secondTab.unmount();
  assert.deepEqual(result, { shown: 0, status: "signedOut" });
});

test("片方のタブで別のアカウントに入り直すと、もう片方のタブもそのアカウントの内容になる", async () => {
  serveSharedSession("mika");
  const [firstTab, secondTab] = [await openTab(), await openTab()];
  await act(() => firstTab.auth.signIn("ken", "password"));
  await act();
  const result = { account: secondTab.auth.account?.username, previous: countShown(PRIVATE_TITLES.mika), current: countShown(PRIVATE_TITLES.ken) };
  await firstTab.unmount();
  await secondTab.unmount();
  assert.deepEqual(result, { account: "ken", previous: 0, current: 2 });
});

test("開いたときの確認の答えが遅れて届いても、先に済んだログインを取り消さない", async () => {
  let answerSessionCheck = null;
  serveApi(({ path }) => {
    if (path === "/api/accounts/session") return new Promise((resolve) => { answerSessionCheck = () => resolve({ status: 401, json: { error: "ログインしてください。" } }); });
    return { json: path === "/api/accounts/login" ? ACCOUNTS.mika : { data: { public_recipes: [], private_recipes: [], shared_recipes: [] } } };
  });
  const tab = await openTab();
  await act(() => tab.auth.signIn("mika", "password"));
  await act(() => answerSessionCheck());
  const { status } = tab.auth;
  await tab.unmount();
  assert.equal(status, "signedIn");
});

test("開いてすぐの読み込みで、ログインが切れていると分かったら、ログアウトした画面にする", async () => {
  serveApi(({ path }) => (path === "/api/accounts/session" ? { json: ACCOUNTS.mika } : { status: 401, json: { error: "ログインしてください。" } }));
  const tab = await openTab();
  const { status } = tab.auth;
  await tab.unmount();
  assert.equal(status, "signedOut");
});

test("サーバーにつながらないあいだは、払っても消えない再試行の知らせを1つだけ出し、つながったら消す", async () => {
  platform.toasts.length = 0;
  let isDown = true;
  serveApi(({ path }) => (isDown ? { status: 500, json: { error: "サーバーで問題が起きました" } } : { json: path === "/api/recipes/mine" ? { data: { public_recipes: [], private_recipes: [], shared_recipes: [] } } : ACCOUNTS.mika }));
  const tab = await openTab();
  const retry = () => act(() => platform.toasts.at(-1).action.onClick());
  await retry();
  const shownWhileDown = platform.toasts.map(({ message, description, dismissible }) => ({ message, description, dismissible }));
  isDown = false;
  await retry();
  const { status } = tab.auth;
  await tab.unmount();
  assert.deepEqual(shownWhileDown, [{ message: "サーバーに接続できませんでした。", description: "サーバーで問題が起きました", dismissible: false }]);
  assert.deepEqual([status, platform.toasts], ["signedIn", []]);
});
