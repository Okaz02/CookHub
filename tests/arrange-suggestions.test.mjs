import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, loadFromApp, mount, mountedProps, platform, React, serveApi } from "./support/app-harness.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const { AuthGate } = loadFromApp("components/user/AuthGate.tsx");
const Home = loadFromApp("app/tabs/index.tsx").default;

const recipe = (id, title) => ({
  id, title, thumbnail: null, visibility: "public", is_fork: false, stars_count: 0, changes_count: 0, arrangements_count: 0,
  last_change: null, updated_at: "2026-01-01T00:00:00Z", owner: { user_id: 1, username: "全国の郷土料理", avatar_url: null },
});
const UDON = { recipe: recipe("udon", "しっぽくうどん"), reason: "nearby", prefecture: "香川県", last_viewed_at: null, latest_arrangement: null };
const MISO_SOUP = { recipe: recipe("miso", "味噌汁"), reason: "nationwide", prefecture: "愛媛県", last_viewed_at: null, latest_arrangement: null };
const OLD_CURRY = { recipe: recipe("curry", "昔のカレー"), reason: "seen_long_ago", prefecture: null, last_viewed_at: "2026-02-03T00:00:00Z", latest_arrangement: { id: "my-curry", title: "わたしのカレー" } };

const textOf = (node) => (Array.isArray(node) ? node.map(textOf).join("") : typeof node === "string" ? node : "");
const shownTexts = () => mountedProps("Text").map(({ children }) => textOf(children));

async function openHome(suggestions) {
  const requests = serveApi(({ method, path }) => {
    if (path === "/api/accounts/session") return { json: { user_id: 9, username: "mika", avatar_url: null } };
    if (path === "/api/recipes/home") return { json: { data: { arrange_suggestions: suggestions, feed_events: [], active_recipes: [], popular_recipes: [] } } };
    if (method === "POST") return { status: 201, json: { data: { id: `${path.split("/")[3]}-arranged` } } };
  });
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(AuthGate, null, React.createElement(Home))));
  return { app, requests };
}

test("なぜ出ているかを添えて、地元・全国・昔見たレシピをまとめて出す", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 11, 31) });
  const { app } = await openHome([UDON, MISO_SOUP, OLD_CURRY]);
  const texts = shownTexts();
  await app.unmount();
  for (const text of ["地元・香川県の料理", "愛媛県の料理", "11か月前に見たレシピ", "地元の推定: IP Geolocation by DB-IP"]) assert.ok(texts.includes(text), text);
});

test("地元の推定を使っていなければ、その出典は出さない", async () => {
  const { app } = await openHome([MISO_SOUP]);
  const texts = shownTexts();
  await app.unmount();
  assert.ok(texts.includes("愛媛県の料理"));
  assert.ok(!texts.some((text) => text.includes("DB-IP")));
});

test("元のレシピからも、前のアレンジからもアレンジを作れる", async () => {
  const openedEditors = [];
  platform.router.push = ({ params }) => openedEditors.push(params.id);
  const { app, requests } = await openHome([OLD_CURRY]);
  await act(() => mountedProps("Pressable").find(({ accessibilityLabel }) => accessibilityLabel === "アレンジする").onPress());
  await act(() => buttonLabelled("前のアレンジをアレンジする").onPress());
  await app.unmount();
  assert.deepEqual(requests.filter(({ method }) => method === "POST").map(({ path }) => path), ["/api/recipes/curry/fork", "/api/recipes/my-curry/fork"]);
  assert.deepEqual(openedEditors, ["curry-arranged", "my-curry-arranged"]);
});
