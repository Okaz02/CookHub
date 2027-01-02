import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, loadFromApp, mount, mountedProps, platform, React, requireFromApp, serveApi } from "./support/app-harness.mjs";
import { openRecipeScreen, recipePage, VIEWER } from "./support/recipe-screen.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const TabsLayout = loadFromApp("app/tabs/_layout.tsx").default;
const OpenedPagesLayout = loadFromApp("app/tabs/(opened)/_layout.tsx").default;
const { TabRouter } = requireFromApp("expo-router/build/react-navigation/routers/TabRouter");
const { createInitialState } = requireFromApp("expo-router/build/react-navigation/core/createInitialState");

async function propsOfMounted(layout, ...componentNames) {
  serveApi(() => ({ json: VIEWER }));
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(layout)));
  const props = componentNames.map((componentName) => mountedProps(componentName));
  await app.unmount();
  return props;
}

// Runs the app's tab settings on expo-router's own TabRouter.
async function openTabs() {
  const [[{ backBehavior }], screens] = await propsOfMounted(TabsLayout, "Tabs", "TabsScreen");
  const routeNames = screens.map(({ name }) => name);
  const routerOptions = {
    routeNames,
    routeGetIdList: Object.fromEntries(screens.map(({ name, dangerouslySingular }) => [name, dangerouslySingular && (() => dangerouslySingular(name, {}))])),
  };
  const router = TabRouter({ backBehavior });
  let state = createInitialState({ routeNames });
  const dispatch = (action) => { state = router.getStateForAction(state, action, routerOptions).state; };
  return {
    openTab: (name) => dispatch({ type: "NAVIGATE", payload: { name } }),
    openPage(pageName) {
      dispatch({ type: "NAVIGATE", payload: { name: "(opened)", params: { screen: pageName } } });
      const pages = [...(state.routes[state.index].state?.routes ?? []), { name: pageName }];
      state = { ...state, routes: state.routes.map((route, index) => (index === state.index ? { ...route, state: { routes: pages } } : route)) };
    },
    back: () => dispatch({ type: "GO_BACK" }),
    shownTab: () => state.routes[state.index].name,
    openedPages: () => state.routes[state.index].state.routes.map(({ name }) => name),
  };
}

test("検索へ戻ってから開いたレシピの下に、前に開いたレシピは残らない", async () => {
  const tabs = await openTabs();
  tabs.openTab("search");
  tabs.openPage("recipe A");
  tabs.back();
  tabs.openPage("recipe B");
  const openedPages = tabs.openedPages();
  tabs.back();
  assert.deepEqual([openedPages, tabs.shownTab()], [["recipe B"], "search"]);
});

test("開いたページの「←」は、開いたときのタブへ戻る", async () => {
  const tabs = await openTabs();
  tabs.openTab("search");
  tabs.openPage("recipe A");
  tabs.openTab("index");
  tabs.openPage("recipe B");
  tabs.back();
  assert.equal(tabs.shownTab(), "index");
});

test("リンクから直接開いたページの「←」は、ホームを開く", async () => {
  const [[{ screenOptions }]] = await propsOfMounted(OpenedPagesLayout, "Stack");
  const navigation = { getState: () => ({ routes: [{ key: "first" }, { key: "second" }] }) };
  const { headerLeft: FirstPageArrow } = screenOptions({ navigation, route: { key: "first" } });
  const openedPages = [];
  Object.assign(platform.router, { canGoBack: () => false, replace: (href) => openedPages.push(href) });
  const arrow = await mount(React.createElement(FirstPageArrow));
  await act(() => mountedProps("HeaderBackButton")[0].onPress());
  await arrow.unmount();
  assert.deepEqual(openedPages, ["/tabs"]);
  assert.equal(screenOptions({ navigation, route: { key: "second" } }).headerLeft, undefined);
});

test("レシピのページから開く編集画面は、投稿の一覧の上に開く", async () => {
  const openings = [];
  for (const [canEdit, label] of [[true, "編集する"], [false, "アレンジして作る"]]) {
    const permissions = { admin: canEdit, push: canEdit, pull: true, member: canEdit };
    const { app } = await openRecipeScreen(() => ({ json: { data: recipePage({ permissions }) } }));
    platform.router.push = (href, options) => openings.push([href, options]);
    await act(() => buttonLabelled(label).onPress());
    await app.unmount();
  }
  const editorOnPosts = [{ pathname: "/tabs/post/write", params: { id: "r" } }, { withAnchor: true }];
  assert.deepEqual(openings, [editorOnPosts, editorOnPosts]);
});
