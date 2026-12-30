import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, inputWithPlaceholder, loadFromApp, mount, platform, React, serveApi } from "./support/app-harness.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");

test("メールアドレスの前後に入った空白は送らない（API は空白付きを断る）", async () => {
  const requests = serveApi(({ path }) => (path === "/api/accounts/register" ? { status: 201, json: { user_id: 1, username: "mika" } } : { status: 401, json: { error: "認証が必要です" } }));
  platform.router.replace = () => {};
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(loadFromApp("app/sign-up.tsx").default)));
  const type = (placeholder, text) => act(() => inputWithPlaceholder(placeholder).onChangeText(text));
  await type("ユーザー名", "mika");
  await type("メールアドレス", " mika@example.com ");
  await type("パスワード・8文字以上", " correct horse ");
  await act(() => buttonLabelled("登録する").onPress());
  await app.unmount();
  const sent = requests.find(({ path }) => path === "/api/accounts/register")?.body;
  assert.deepEqual(sent, { username: "mika", email: "mika@example.com", password: " correct horse " });
});
