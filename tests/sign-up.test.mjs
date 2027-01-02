import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, inputWithPlaceholder, loadFromApp, mount, mountedProps, platform, React, serveApi } from "./support/app-harness.mjs";

const { AuthProvider, useAuth } = loadFromApp("context/AuthContext.tsx");

const type = (placeholder, text) => act(() => inputWithPlaceholder(placeholder).onChangeText(text));
const press = (label) => act(() => buttonLabelled(label).onPress());

async function openScreen(screenPath, answers) {
  platform.toasts.length = 0;
  const visitedPaths = [];
  const requests = serveApi((request) => answers[request.path]?.(request) ?? { status: 401, json: { error: "認証が必要です" } });
  platform.router.replace = (path) => visitedPaths.push(path);
  let account = null;
  function CaptureAccount() {
    ({ account } = useAuth());
    return null;
  }
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(CaptureAccount), React.createElement(loadFromApp(screenPath).default)));
  const sentTo = (path) => requests.filter((request) => request.path === path).map(({ body }) => body);
  return { app, visitedPaths, sentTo, signedInAs: () => account?.username };
}

test("登録は、メールの確認コードを入れてから終わる（メールアドレスの前後の空白は送らず、全角の数字は半角で送る）", async () => {
  let registrationCount = 0;
  const { app, sentTo, signedInAs } = await openScreen("app/sign-up.tsx", {
    "/api/accounts/register": () => ({ status: 202, json: { registration_id: `registration-${++registrationCount}` } }),
    "/api/accounts/register/verify": ({ body }) =>
      body.code === "123456" ? { status: 201, json: { user_id: 1, username: "mika" } } : { status: 400, json: { error: "確認コードが正しくないか、期限が切れています" } },
  });
  await type("ユーザー名", "mika");
  await type("メールアドレス", " mika@example.com ");
  await type("パスワード・8文字以上", " correct horse ");
  await press("確認コードを送る");
  assert.deepEqual(sentTo("/api/accounts/register"), [{ username: "mika", email: "mika@example.com", password: " correct horse " }]);

  await type("確認コード", "12");
  await press("登録する");
  assert.deepEqual(sentTo("/api/accounts/register/verify"), []);

  await type("確認コード", "000000");
  await press("登録する");
  assert.equal(platform.toasts.at(-1).description, "確認コードが正しくないか、期限が切れています");
  assert.equal(signedInAs(), undefined);

  await press("確認コードを送り直す");
  await type("確認コード", "１２３４５６");
  await press("登録する");
  const registeredName = signedInAs();
  await app.unmount();
  assert.deepEqual(sentTo("/api/accounts/register/verify").at(-1), { registration_id: "registration-2", code: "123456" });
  assert.equal(registeredName, "mika");
});

test("確認コードと新しいパスワードで再設定し、ログイン画面に戻る", async () => {
  const { app, visitedPaths, sentTo } = await openScreen("app/reset-password.tsx", {
    "/api/accounts/password-reset": () => ({ status: 202, json: { reset_id: "reset-1" } }),
    "/api/accounts/password-reset/confirm": () => ({ json: { ok: true } }),
  });
  await type("登録したメールアドレス", " mika@example.com ");
  await press("確認コードを送る");
  await type("確認コード", "１２３４５６");
  await type("新しいパスワード・8文字以上", "short");
  await press("パスワードを変更する");
  assert.deepEqual(sentTo("/api/accounts/password-reset/confirm"), []);

  await type("新しいパスワード・8文字以上", "battery staple");
  await press("パスワードを変更する");
  await app.unmount();
  assert.deepEqual(sentTo("/api/accounts/password-reset"), [{ email: "mika@example.com" }]);
  assert.deepEqual(sentTo("/api/accounts/password-reset/confirm"), [{ reset_id: "reset-1", code: "123456", password: "battery staple" }]);
  assert.deepEqual(visitedPaths, ["/login"]);
});

test("ログインすると、入口の画面はタブに置き換わり、戻る先に残らない", async () => {
  const entranceOf = async (sessionAnswer) => {
    serveApi(() => sessionAnswer);
    const app = await mount(React.createElement(loadFromApp("app/_layout.tsx").default));
    const [{ guard, redirectTo, children }] = mountedProps("Protected");
    await app.unmount();
    return { isOpen: guard, redirectTo, screens: children.map(({ props }) => props.name) };
  };
  const screens = ["welcome", "login", "sign-up", "reset-password"];
  assert.deepEqual(await entranceOf({ status: 401, json: { error: "認証が必要です" } }), { isOpen: true, redirectTo: "tabs", screens });
  assert.deepEqual(await entranceOf({ json: { user_id: 1, username: "mika", avatar_url: null } }), { isOpen: false, redirectTo: "tabs", screens });
});
