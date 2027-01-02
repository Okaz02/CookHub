import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, createTestStack, loadFromApp, mount, React, requireFromApp, serveApi } from "./support/app-harness.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const { resolveHref } = requireFromApp("expo-router/build/link/href");
const { getStateFromPath } = requireFromApp("expo-router/build/fork/getStateFromPath");

const USER_SCREENS = { index: "", stars: "stars", followers: "followers", following: "following" };
const LINKING_CONFIG = { screens: { "user/[username]": { path: "tabs/user/:username", screens: USER_SCREENS } } };

// What the router hands to the screen after a tap on a link to this user.
function routeParamsAfterOpening(username, subpage) {
  const href = resolveHref({ pathname: `/tabs/user/[username]${subpage}`, params: { username } });
  return getStateFromPath(href, LINKING_CONFIG).routes[0].state.routes[0].params;
}

const PROFILE = { user_id: 7, avatar_url: null, bio: null, followed_by_viewer: false, followers_count: 0, original_recipes: [], arrangements: [] };
const ACCOUNT = { user_id: 1, username: "owner", avatar_url: null };

async function openUserScreen(username, screenName) {
  const requests = serveApi(({ path }) => ({ json: path === "/api/accounts/session" ? ACCOUNT : { data: /^\/api\/users\/[^/]+$/.test(path) ? { ...PROFILE, username } : [] } }));
  const Screen = loadFromApp(`app/tabs/(opened)/user/[username]/${screenName}.tsx`).default;
  const { TestStack } = createTestStack({ [screenName]: Screen }, screenName, routeParamsAfterOpening(username, screenName === "index" ? "" : `/${screenName}`));
  const screen = await mount(React.createElement(AuthProvider, null, React.createElement(TestStack)));
  return { requests, screen };
}

const userRequests = (requests) => [...new Set(requests.map(({ path }) => path).filter((path) => path.startsWith("/api/users/")))];

test("% を含む名前のユーザーを開くと、別人ではなく本人のプロフィールを読み込み、本人をフォローする", async () => {
  const { requests, screen } = await openUserScreen("m%69ka", "index");
  await act(() => buttonLabelled("フォローする").onPress());
  await screen.unmount();
  assert.deepEqual(userRequests(requests), ["/api/users/m%2569ka", "/api/users/m%2569ka/follow"]);
});

for (const [screenName, apiPath] of [["stars", "recipes"], ["followers", "followers"], ["following", "following"]]) {
  test(`% を含む名前のユーザーの ${screenName} の一覧も、本人のものを読み込む`, async () => {
    const { requests, screen } = await openUserScreen("m%69ka", screenName);
    await screen.unmount();
    assert.deepEqual(userRequests(requests), [`/api/users/m%2569ka/${apiPath}`]);
  });
}

test("日本語や記号を含む名前のユーザーも、これまでどおり開ける", async () => {
  for (const username of ["みか", "100%", "a b&c"]) {
    const { requests, screen } = await openUserScreen(username, "followers");
    await screen.unmount();
    assert.deepEqual(userRequests(requests), [`/api/users/${encodeURIComponent(username)}/followers`]);
  }
});
