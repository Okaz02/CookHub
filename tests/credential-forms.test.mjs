import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, createTestStack, inputWithPlaceholder, loadFromApp, mount, mountedProps, platform, React, serveApi } from "./support/app-harness.mjs";

const { AuthProvider, useAuth } = loadFromApp("context/AuthContext.tsx");
const ACCOUNT = { user_id: 1, username: "mika", email: "mika@example.com", avatar_url: null };
const TYPED = { username: "mika", email: "mika@example.com", password: "correct horse battery" };

const type = (placeholder, text) => act(() => inputWithPlaceholder(placeholder).onChangeText(text));

async function openWelcome() {
  serveApi(({ path }) => {
    if (path === "/api/accounts/login") return { json: ACCOUNT };
    if (path === "/api/accounts/logout") return { json: { ok: true } };
    return { status: path === "/api/accounts/session" ? 401 : 409, json: { error: "すでに使われています。" } };
  });
  let auth;
  function SignedInTabs() {
    auth = useAuth();
    return null;
  }
  const screens = { welcome: () => null, "sign-up": loadFromApp("app/sign-up.tsx").default, login: loadFromApp("app/login.tsx").default, "reset-password": loadFromApp("app/reset-password.tsx").default, tabs: SignedInTabs };
  const { TestStack, dispatch, declareRoutes } = createTestStack(screens, "welcome");
  // app/_layout.tsx guards every screen but the tabs this way.
  function EntranceGuard() {
    const { account } = useAuth();
    React.useEffect(() => declareRoutes(account ? ["tabs"] : Object.keys(screens), { name: "tabs", redirect: true }), [account]);
    return null;
  }
  platform.router.push = (href) => dispatch("PUSH", href.slice(1));
  platform.router.replace = (href) => dispatch("REPLACE", href.slice(1));
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(TestStack), React.createElement(EntranceGuard)));
  return {
    app,
    logOut: async () => {
      await act(() => auth.signOut());
      await act(() => platform.router.replace("/welcome"));
    },
  };
}

const typedValuesStillMounted = () => mountedProps("TextInput").map((props) => props.value).filter(Boolean);

test("登録画面に入力してからログインしてログアウトしても、入力したパスワードやメールアドレスは残らない", async () => {
  const { app, logOut } = await openWelcome();
  await act(() => platform.router.push("/sign-up"));
  await type("ユーザー名", TYPED.username);
  await type("メールアドレス", TYPED.email);
  await type("パスワード・8文字以上", TYPED.password);
  await act(() => buttonLabelled("すでにアカウントをお持ちの方はこちら").onPress());
  await type("ユーザー名", TYPED.username);
  await type("パスワード", TYPED.password);
  await act(() => buttonLabelled("ログイン").onPress());
  await logOut();
  const leftovers = typedValuesStillMounted();
  await app.unmount();
  assert.deepEqual(leftovers, []);
});

test("ログイン画面に入力してから登録画面に移っても、入力したパスワードは残らない", async () => {
  const { app } = await openWelcome();
  await act(() => platform.router.push("/login"));
  await type("ユーザー名", TYPED.username);
  await type("パスワード", TYPED.password);
  await act(() => buttonLabelled("アカウントをお持ちでない方はこちら").onPress());
  const leftovers = typedValuesStillMounted();
  await app.unmount();
  assert.deepEqual(leftovers, []);
});
