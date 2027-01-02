import test from "node:test";
import assert from "node:assert/strict";
import { act, answerInParts, buttonLabelled, createTestStack, inputWithPlaceholder, loadFromApp, mount, mountedProps, platform, React, serveApi, shownTexts } from "./support/app-harness.mjs";
import { openRecipeScreen, OTHER_USER, recipePage, VIEWER } from "./support/recipe-screen.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const { AuthGate } = loadFromApp("components/user/AuthGate.tsx");

const recipes = (count, name, fields) => Array.from({ length: count }, (_, index) => recipePage({ id: `${name}${index}`, title: `${name}${index}`, ...fields }));
const idsOf = (rows) => rows.map(({ id }) => id);

async function openScreen(screenPath, answerFor, params = {}) {
  const requests = serveApi((request) => (request.path === "/api/accounts/session" ? { json: VIEWER } : answerFor(request)));
  const { TestStack } = createTestStack({ screen: loadFromApp(screenPath).default }, "screen", params);
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(AuthGate, null, React.createElement(TestStack))));
  return { app, queries: () => requests.filter(({ method, path }) => method === "GET" && path !== "/api/accounts/session").map(({ searchParams }) => searchParams.toString()) };
}

const pageList = () => mountedProps("FlatList").find(({ horizontal }) => !horizontal);
const shownKeys = () => pageList().data.map(({ key }) => key);
const reachEnd = (...lists) => act(() => (lists.length > 0 ? lists : [pageList()]).forEach((list) => list.onEndReached?.()));

const USER = { user_id: 2, username: "ken", avatar_url: null, bio: null, followed_by_viewer: false, followers_count: 0 };
const openUserPage = (lists) => openScreen("app/tabs/(opened)/user/[username]/index.tsx", (request) => answerInParts(lists, request, USER), { username: "ken" });

test("下まで進むたびに続きの30件を読み、最後まで読んだら頼まない", async () => {
  const original_recipes = recipes(70, "r");
  const { app, queries } = await openUserPage({ original_recipes, arrangements: [] });
  const lengths = [shownKeys().length];
  for (let step = 0; step < 3; step++) {
    await reachEnd();
    lengths.push(shownKeys().length);
  }
  const keys = shownKeys();
  await app.unmount();
  assert.deepEqual(lengths, [30, 60, 70, 70]);
  assert.deepEqual(keys, idsOf(original_recipes));
  assert.deepEqual(queries(), ["", "list=original_recipes&offset=30", "list=original_recipes&offset=60"]);
});

test("読んでいる間に先頭に増えたレシピで、同じ行を2回出さない", async () => {
  const lists = { original_recipes: recipes(70, "r"), arrangements: [] };
  const { app } = await openUserPage(lists);
  lists.original_recipes.unshift(...recipes(1, "new"));
  await reachEnd();
  const keys = shownKeys();
  await app.unmount();
  assert.deepEqual(keys, idsOf(recipes(59, "r")));
});

test("画面に戻ると、出していた行を全部読み直し、その間に読んだ続きも残す", async () => {
  const lists = { original_recipes: recipes(100, "r"), arrangements: [] };
  let answerReload = null;
  const { app, queries } = await openScreen(
    "app/tabs/(opened)/user/[username]/index.tsx",
    async (request) => {
      if (request.searchParams.has("limit")) await new Promise((resolve) => { answerReload = resolve; });
      return answerInParts(lists, request, USER);
    },
    { username: "ken" }
  );
  await reachEnd();
  lists.original_recipes = lists.original_recipes.filter(({ id }) => id !== "r5");
  await act(() => platform.leaveAndComeBack());
  await reachEnd();
  const lengthBeforeAnswer = shownKeys().length;
  await act(() => answerReload());
  const keys = shownKeys();
  await app.unmount();
  assert.equal(lengthBeforeAnswer, 90);
  assert.equal(queries().at(-2), "limit=60");
  assert.ok(!keys.includes("r5"));
  assert.deepEqual(keys, idsOf(lists.original_recipes.slice(0, keys.length)));
  assert.ok(keys.length >= 89);
});

test("続きを読めなかったら知らせ、もう一度下まで進めば読める", async () => {
  const lists = { original_recipes: recipes(40, "r"), arrangements: [] };
  let isDown = false;
  const { app } = await openScreen(
    "app/tabs/(opened)/user/[username]/index.tsx",
    (request) => (isDown ? { status: 500, json: { error: "サーバーで問題が起きました" } } : answerInParts(lists, request, USER)),
    { username: "ken" }
  );
  platform.toasts.length = 0;
  isDown = true;
  await reachEnd();
  const lengthAfterFailure = shownKeys().length;
  isDown = false;
  await reachEnd();
  const length = shownKeys().length;
  await app.unmount();
  assert.deepEqual(platform.toasts, [{ kind: "error", message: "続きを読み込めませんでした。", description: "サーバーで問題が起きました" }]);
  assert.deepEqual([lengthAfterFailure, length], [30, 40]);
});

test("自分のレシピは、公開中を最後まで読んでから非公開を続け、見出しには全部の件数を出す", async () => {
  const lists = { public_recipes: recipes(35, "public"), private_recipes: recipes(31, "private"), shared_recipes: recipes(1, "shared", { owner: OTHER_USER }) };
  const { app, queries } = await openScreen("app/tabs/post/index.tsx", (request) => answerInParts(lists, request));
  const headings = () => pageList().data.filter(({ props }) => props.title).map(({ props }) => `${props.title} ${props.count}`);
  const shownHeadings = [headings()];
  await reachEnd();
  shownHeadings.push(headings());
  await reachEnd();
  shownHeadings.push(headings());
  const keys = shownKeys();
  await app.unmount();
  assert.deepEqual(shownHeadings, [["公開中 35"], ["公開中 35", "非公開 31"], ["公開中 35", "非公開 31", "共同編集中 1"]]);
  assert.deepEqual(keys, ["公開中", ...idsOf(lists.public_recipes), "非公開", ...idsOf(lists.private_recipes), "共同編集中", "shared0"]);
  assert.deepEqual(queries(), ["", "list=public_recipes&offset=30", "list=private_recipes&offset=30"]);
});

test("ホームは、横の一覧も下の動きも、進んだところだけ続きを読む", async () => {
  const feedEvent = (id) => ({ id, kind: "update", feed_note: null, created_at: "2026-12-01T00:00:00Z", actor: OTHER_USER, recipe: { id: "r", title: "カレー", thumbnail: null } });
  const lists = { feed_events: Array.from({ length: 40 }, (_, index) => feedEvent(index + 1)), active_recipes: recipes(20, "active"), popular_recipes: recipes(50, "popular") };
  const { app, queries } = await openScreen("app/tabs/index.tsx", (request) => answerInParts(lists, request, { arrange_suggestions: [] }));
  const carousels = () => mountedProps("FlatList").filter(({ horizontal }) => horizontal);
  await reachEnd(...carousels(), pageList());
  const lengths = [...carousels().map(({ data }) => data.length), shownKeys().length];
  await app.unmount();
  assert.deepEqual(lengths, [20, 50, 40]);
  assert.deepEqual(queries().toSorted(), ["", "list=feed_events&offset=30", "list=popular_recipes&offset=30"]);
});

test("検索の続きは、出ている結果と同じ条件で読み、条件を変えたあとに届いた続きは捨てる", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const found = { 味噌: recipes(50, "miso"), 肉: recipes(1, "meat") };
  let answerNextPart = null;
  const { app, queries } = await openScreen("app/tabs/search.tsx", async (request) => {
    if (request.path !== "/api/recipes/search") return { json: { data: [] } };
    if (request.searchParams.has("offset")) await new Promise((resolve) => { answerNextPart = resolve; });
    return answerInParts({ recipes: found[request.searchParams.get("q")] }, request, { users: [] });
  });
  const search = async (text) => {
    await act(() => inputWithPlaceholder("レシピ名・材料・作者で検索").onChangeText(text));
    await act(() => t.mock.timers.tick(300));
  };
  await search("味噌");
  await reachEnd();
  await search("肉");
  await act(() => answerNextPart());
  const keys = shownKeys();
  await app.unmount();
  assert.deepEqual(keys, ["meat0"]);
  assert.ok(queries().includes(`q=${encodeURIComponent("味噌")}&offset=30`));
});

test("検索の結果を下まで読み進めても、見つかった人は残る", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { app } = await openScreen("app/tabs/search.tsx", ({ path, searchParams }) => {
    if (path !== "/api/recipes/search") return { json: { data: [] } };
    return answerInParts({ recipes: recipes(50, "miso") }, { searchParams }, { users: searchParams.has("offset") ? [] : [{ user_id: 3, username: "miso_taro", avatar_url: null }] });
  });
  await act(() => inputWithPlaceholder("レシピ名・材料・作者で検索").onChangeText("miso"));
  await act(() => t.mock.timers.tick(300));
  await reachEnd();
  const shownRecipes = shownKeys().length;
  const isPersonShown = shownTexts().includes("miso_taro");
  await app.unmount();
  assert.deepEqual([shownRecipes, isPersonShown], [50, true]);
});

test("レシピのアレンジは、直接のアレンジを読み終えてから、ほかの人数・環境を続ける", async () => {
  const node = (fields) => ({ ...fields, variant: "arrange", tree_parent_id: "r" });
  const lists = { arrangements: recipes(33, "a").map(node), other_setup_recipes: recipes(2, "o").map(node), pull_requests: [] };
  const { app } = await openRecipeScreen((request) => answerInParts(lists, request, recipePage()));
  await act(() => buttonLabelled("アレンジ 35").onPress());
  const lengths = [shownKeys().length];
  await reachEnd();
  lengths.push(shownKeys().length);
  const keys = shownKeys();
  await app.unmount();
  assert.deepEqual(lengths, [30, 36]);
  assert.deepEqual(keys.slice(-3), ["otherSetups", "o0", "o1"]);
});

test("あとから始める読み込みは、始めた最初の表示から「読み込み中」になる", async (t) => {
  const { useFocusedRequest } = loadFromApp("hooks/useFocusedRequest.ts");
  const fetchAnswer = async () => "答え";
  const shown = [];
  let startLoading;
  function Page() {
    const [isStarted, setIsStarted] = React.useState(false);
    startLoading = () => setIsStarted(true);
    const { data, isLoading } = useFocusedRequest(isStarted ? fetchAnswer : null, "");
    if (isStarted) shown.push(data ?? (isLoading ? "読み込み中" : "空"));
    return null;
  }
  const page = await mount(React.createElement(Page));
  t.after(() => page.unmount());
  await act(() => startLoading());
  assert.deepEqual(shown.filter((text, index) => text !== shown[index - 1]), ["読み込み中", "答え"]);
});
