import test from "node:test";
import assert from "node:assert/strict";
import { act, answerInParts, buttonLabelled, createTestStack, loadFromApp, mount, mountedProps, pageText, platform, React, serveApi, textIn } from "./support/app-harness.mjs";
import { proposalDetail, recipePage, VIEWER } from "./support/recipe-screen.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const { AuthGate } = loadFromApp("components/user/AuthGate.tsx");
const { NewNotificationCountProvider } = loadFromApp("context/NewNotificationCountContext.tsx");
const { AccountButtons } = loadFromApp("components/user/AccountButtons.tsx");
const Notifications = loadFromApp("app/tabs/(opened)/notifications.tsx").default;

const KEN = { user_id: 3, username: "ken", avatar_url: null };
const anHourAgo = () => new Date(Date.now() - 3_600_000).toISOString();

const aboutProposal = (id, kind, changes = {}) => ({
  id: `proposal-${id}`, kind, is_unread: false, needs_answer: false, happened_at: anHourAgo(), actor: KEN, comment: null,
  pull_request: { id, title: `提案${id}`, target_title: "肉じゃが" }, ...changes,
});
const aboutRecipe = (role, changes = {}) => ({
  id: "recipe-AAAAAAAAAAAA", kind: "add_member", is_unread: false, needs_answer: false, happened_at: anHourAgo(), actor: KEN, role,
  recipe: { id: "AAAAAAAAAAAA", title: "雑煮" }, ...changes,
});
const aboutReport = (comment, changes = {}) => ({
  id: "recipe-CCCCCCCCCCCC", kind: "cook", is_unread: false, needs_answer: false, happened_at: anHourAgo(), actor: KEN, comment,
  recipe: { id: "CCCCCCCCCCCC", title: "肉じゃが" }, ...changes,
});
const reactionTo = (kind, peopleCount) => ({
  id: kind, kind, people_count: peopleCount, happened_at: anHourAgo(), latest_person: KEN, recipe: kind === "follow" ? null : { id: "BBBBBBBBBBBB", title: "カレー" },
});

// Counts and clears the way the API does: the first part of "for_you" makes the number 0.
function serveNotifications({ forYou = [], reactions = [], newCount = 0 } = {}) {
  const server = { newCount, forYou, reactions, isListDown: false };
  server.requests = serveApi((request) => {
    if (request.path === "/api/accounts/session") return { json: VIEWER };
    if (request.path === "/api/users/me/notifications/count") return { json: { data: { new_count: server.newCount } } };
    if (request.path !== "/api/users/me/notifications") return undefined;
    if (server.isListDown) return { status: 500, json: { error: "down" } };
    if (!request.searchParams.has("list")) server.newCount = 0;
    return answerInParts({ for_you: server.forYou, reactions: server.reactions }, request);
  });
  server.listRequests = () => server.requests.filter(({ path }) => path === "/api/users/me/notifications").length;
  return server;
}

async function mountSignedIn(t, ...elements) {
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(AuthGate, null, React.createElement(NewNotificationCountProvider, null, ...elements))));
  t.after(() => app.unmount());
}

const bellLabels = () => mountedProps("Pressable").map((props) => props.accessibilityLabel).filter((label) => label?.startsWith("通知"));

const refreshByReturning = () => act(() => platform.AppState.change("active"));

test("アイコンの横のベルは、新着があるときだけ、数を出す", async (t) => {
  const server = serveNotifications({ newCount: 0 });
  await mountSignedIn(t, React.createElement(AccountButtons));
  assert.deepEqual([bellLabels(), pageText()], [["通知"], ""]);
  for (const [newCount, label, shownNumber] of [[3, "通知 3件", "3"], [100, "通知 100件", "99+"]]) {
    server.newCount = newCount;
    await refreshByReturning();
    assert.deepEqual([bellLabels(), pageText()], [[label], shownNumber]);
  }
  const openedPages = [];
  platform.router.navigate = (href) => openedPages.push(href);
  await act(() => buttonLabelled("通知 100件").onPress());
  assert.deepEqual(openedPages, ["/tabs/notifications"]);
});

test("返事待ちの提案は、新しいほかの通知より上に、見出しを付けて出す", async (t) => {
  serveNotifications({
    forYou: [
      aboutProposal(1, "propose", { needs_answer: true, is_unread: true }),
      aboutProposal(2, "comment", { needs_answer: true, comment: "半分に切りました" }),
      aboutProposal(3, "merge", { is_unread: true }),
      aboutProposal(4, "close"),
      aboutRecipe("editor"),
    ],
  });
  await mountSignedIn(t, React.createElement(Notifications));
  assert.equal(pageText(), [
    "あなた宛て", "みんなの反応",
    "返事待ちの提案", "提案1", "kenさんから「肉じゃが」へ ・ 1時間前", "提案2", "半分に切りました", "kenさんのコメント ・ 1時間前",
    "ほかの通知", "提案3", "kenさんが取り込みました ・ 1時間前", "提案4", "kenさんが見送りました ・ 1時間前", "雑煮", "kenさんが、一緒に作る人に追加しました ・ 1時間前",
  ].join(""));
  assert.equal(mountedProps("View").filter((props) => props.accessibilityLabel === "未読").length, 2);

  const openedPages = [];
  platform.router.push = (href) => openedPages.push(href);
  for (const title of ["提案1", "雑煮"]) await act(() => buttonLabelled(title).onPress());
  assert.deepEqual(openedPages, ["/tabs/recipe/proposal/1", "/tabs/recipe/AAAAAAAAAAAA"]);
});

test("作った報告は、ひとことがあれば添えて出し、押すと報告の場所を開く", async (t) => {
  const server = serveNotifications({ forYou: [aboutReport("甘くておいしかったです", { is_unread: true })] });
  await mountSignedIn(t, React.createElement(Notifications));
  assert.equal(pageText(), "あなた宛てみんなの反応肉じゃが甘くておいしかったですkenさんが作りました ・ 1時間前");
  const openedPages = [];
  platform.router.push = (href) => openedPages.push(href);
  await act(() => buttonLabelled("肉じゃが").onPress());
  assert.deepEqual(openedPages, [{ pathname: "/tabs/recipe/[id]", params: { id: "CCCCCCCCCCCC", tab: "cookingReports" } }]);

  server.forYou = [aboutReport(null)];
  await act(platform.leaveAndComeBack);
  assert.equal(pageText(), "あなた宛てみんなの反応肉じゃがkenさんが作りました ・ 1時間前");
});

test("返事待ちの提案がたまっていても、ほかの通知を下に押しやらない", async (t) => {
  serveNotifications({
    forYou: [...[1, 2, 3, 4, 5].map((id) => aboutProposal(id, "propose", { needs_answer: true })), aboutProposal(6, "merge", { is_unread: true })],
  });
  await mountSignedIn(t, React.createElement(Notifications));
  const shownProposals = () => pageText().match(/提案\d/g).join(" ");
  assert.equal(shownProposals(), "提案1 提案2 提案3 提案6");
  await act(() => buttonLabelled("すべて見る").onPress());
  assert.equal(shownProposals(), "提案1 提案2 提案3 提案4 提案5 提案6");
  assert.equal(buttonLabelled("すべて見る"), undefined);
});

test("返事待ちが無ければ見出しは出さず、通知が無ければ、無いと書く", async (t) => {
  const server = serveNotifications({ forYou: [aboutRecipe("viewer")] });
  await mountSignedIn(t, React.createElement(Notifications));
  assert.equal(pageText(), "あなた宛てみんなの反応雑煮kenさんが、見られる人に追加しました ・ 1時間前");
  server.forYou = [];
  await act(platform.leaveAndComeBack);
  assert.equal(pageText(), "あなた宛てみんなの反応まだ通知はありません");
  await act(() => buttonLabelled("みんなの反応").onPress());
  assert.equal(pageText(), "あなた宛てみんなの反応まだ反応はありません");
});

test("いいね・アレンジ・フォローは、別の一覧に1行ずつまとめる", async (t) => {
  serveNotifications({ reactions: [reactionTo("star", 12), reactionTo("arrange", 2), reactionTo("follow", 1)] });
  await mountSignedIn(t, React.createElement(Notifications));
  assert.equal(pageText(), "あなた宛てみんなの反応まだ通知はありません");
  await act(() => buttonLabelled("みんなの反応").onPress());
  assert.equal(pageText(), [
    "あなた宛て", "みんなの反応",
    "カレー", "kenさん、ほか11人 ・ 1時間前", "カレー", "kenさん、ほか1人がアレンジ ・ 1時間前", "フォロワー", "kenさん ・ 1時間前",
  ].join(""));
  const openedPages = [];
  platform.router.push = ({ pathname, params }) => openedPages.push([pathname, params]);
  const rows = mountedProps("Pressable").filter((props) => typeof props.children === "function" && /^(カレー|フォロワー)/.test(textIn(props.children({ pressed: false }))));
  for (const row of rows) await act(() => row.onPress());
  assert.deepEqual(openedPages, [
    ["/tabs/recipe/[id]", { id: "BBBBBBBBBBBB" }],
    ["/tabs/recipe/[id]", { id: "BBBBBBBBBBBB", tab: "arrangements" }],
    ["/tabs/user/[username]/followers", { username: VIEWER.username }],
  ]);
});

test("ページを開くと数は消え、開いているあいだに届いたものは、その場で出る", async (t) => {
  const server = serveNotifications({ newCount: 1, forYou: [aboutProposal(1, "merge")] });
  await mountSignedIn(t, React.createElement(AccountButtons), React.createElement(Notifications));
  assert.deepEqual([bellLabels(), server.listRequests()], [["通知"], 1]);

  Object.assign(server, { newCount: 1, forYou: [aboutProposal(2, "merge"), aboutProposal(1, "merge")] });
  await refreshByReturning();
  assert.match(pageText(), /提案2.*提案1/);
  assert.deepEqual([bellLabels(), server.listRequests()], [["通知"], 2]);
});

test("一覧を読み込めなくても、休みなく読み直さない", async (t) => {
  const server = serveNotifications({ newCount: 1 });
  server.isListDown = true;
  await mountSignedIn(t, React.createElement(AccountButtons), React.createElement(Notifications));
  await refreshByReturning();
  assert.deepEqual([bellLabels(), server.listRequests()], [["通知 1件"], 1]);
});

test("提案を開いて読むと、数が減る", async (t) => {
  let newCount = 1;
  serveApi(({ path }) => {
    if (path === "/api/accounts/session") return { json: VIEWER };
    if (path === "/api/users/me/notifications/count") return { json: { data: { new_count: newCount } } };
    newCount = 0;
    return { json: { data: proposalDetail({}) } };
  });
  const stack = createTestStack({ proposal: loadFromApp("app/tabs/(opened)/recipe/proposal/[prId].tsx").default }, "proposal", { prId: "1" });
  await mountSignedIn(t, React.createElement(AccountButtons), React.createElement(stack.TestStack));
  assert.deepEqual([bellLabels(), newCount], [["通知"], 0]);
});

test("アレンジの通知から開いたレシピは、アレンジの一覧を出している", async (t) => {
  serveApi(({ path }) => {
    if (path === "/api/accounts/session") return { json: VIEWER };
    if (path === "/api/users/me/notifications/count") return { json: { data: { new_count: 0 } } };
    return { json: { data: recipePage({}) } };
  });
  for (const [params, selectedTab] of [[{ id: "r" }, "レシピ"], [{ id: "r", tab: "arrangements" }, "アレンジ"]]) {
    const stack = createTestStack({ recipe: loadFromApp("app/tabs/(opened)/recipe/[id]/index.tsx").default }, "recipe", params);
    await mountSignedIn(t, React.createElement(stack.TestStack));
    const selectedTabs = mountedProps("Pressable").filter((props) => props.accessibilityRole === "tab" && props.accessibilityState.selected);
    assert.equal(textIn(selectedTabs.at(-1).children), selectedTab);
  }
});

test("画面を見ていないあいだは、新着を問い合わせない", async (t) => {
  const server = serveNotifications();
  await mountSignedIn(t, React.createElement(AccountButtons));
  const countRequests = () => server.requests.filter(({ path }) => path.endsWith("/count")).length;
  const before = countRequests();
  await act(() => platform.AppState.change("background"));
  assert.equal(countRequests(), before);
  await refreshByReturning();
  assert.equal(countRequests(), before + 1);
});
