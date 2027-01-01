import test from "node:test";
import assert from "node:assert/strict";

process.env.TEST_PLATFORM = "android";
const { act, loadFromApp, mount, platform, React, serveApi } = await import("./support/app-harness.mjs");

const { AuthProvider, useAuth } = loadFromApp("context/AuthContext.tsx");
const ACCOUNT = { user_id: 1, username: "mika", avatar_url: null };
const ACCESS_TOKEN = "issued-token";
const storedTokens = () => [...platform.secureItems.values()];

async function startApp(answerSession) {
  const requests = serveApi(({ path }) => (path === "/api/accounts/login" ? { json: { ...ACCOUNT, token: ACCESS_TOKEN } } : answerSession()));
  const app = {};
  function CaptureAuth() {
    app.auth = useAuth();
    return null;
  }
  const { unmount } = await mount(React.createElement(AuthProvider, null, React.createElement(CaptureAuth)));
  const sessionTokens = () => requests.filter(({ path }) => path === "/api/accounts/session").map(({ headers }) => headers.get("Authorization"));
  return Object.assign(app, { unmount, sessionTokens });
}

test("スマホでは、アプリを開き直してもログインしたまま", async () => {
  platform.secureItems.clear();
  const firstStart = await startApp(() => ({ json: ACCOUNT }));
  const statusBefore = firstStart.auth.status;
  await act(() => firstStart.auth.signIn("mika", "password"));
  await firstStart.unmount();
  const secondStart = await startApp(() => ({ json: ACCOUNT }));
  const { status, account } = secondStart.auth;
  await secondStart.unmount();
  assert.deepEqual([statusBefore, firstStart.sessionTokens()], ["signedOut", []]);
  assert.deepEqual([status, account, secondStart.sessionTokens()], ["signedIn", ACCOUNT, [`Bearer ${ACCESS_TOKEN}`]]);
});

test("端末に残したログインは、期限が切れていれば消し、つながらないだけなら残す", async () => {
  const statusAndTokensAfter = async (answer) => {
    platform.secureItems.clear();
    const signedInStart = await startApp(() => ({ json: ACCOUNT }));
    await act(() => signedInStart.auth.signIn("mika", "password"));
    await signedInStart.unmount();
    const nextStart = await startApp(() => answer);
    const { status } = nextStart.auth;
    await nextStart.unmount();
    return [status, storedTokens()];
  };
  assert.deepEqual(await statusAndTokensAfter({ status: 401, json: { error: "トークンが無効です" } }), ["signedOut", []]);
  assert.deepEqual(await statusAndTokensAfter({ status: 500, json: { error: "サーバーで問題が起きました" } }), ["loading", [ACCESS_TOKEN]]);
});
