import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, inputWithPlaceholder, platform } from "./support/app-harness.mjs";
import { openRecipeScreen, OTHER_USER, recipePage, VIEWER } from "./support/recipe-screen.mjs";

const CREATE = "/api/recipes/r/pull-request/create";

const proposal = {
  id: 7, title: "塩を減らす", content: null, status: "open", source_recipe_id: "r", target_recipe_id: "t", source_title: "減塩版", target_title: "カレー",
  merged_commit_hash: null, created_at: "2026-12-01T00:00:00Z", merged_at: null, closed_at: null, proposer: VIEWER,
};

const arrangement = (pendingProposal, fields) => ({
  json: {
    data: recipePage({
      owner: VIEWER, permissions: { admin: true, push: true, pull: true, member: true }, is_fork: true, parent_recipe_id: "t", variant: "arrange",
      parent: { id: "t", title: "カレー", owner: OTHER_USER }, pending_proposal: pendingProposal, ...fields,
    }),
  },
});

const openProposalTab = () => act(() => buttonLabelled("提案").onPress());

const shown = () => ({ form: buttonLabelled("提案を送る") !== undefined, pending: buttonLabelled("塩を減らす") !== undefined });

async function send() {
  await act(() => inputWithPlaceholder("何を変えましたか？").onChangeText("塩を減らす"));
  await act(() => buttonLabelled("提案を送る").onPress());
}

test("返事待ちの提案があるアレンジでは、入力欄の代わりにその提案を出す", async () => {
  const { app, requests } = await openRecipeScreen(() => arrangement(proposal));
  const opened = [];
  platform.router.push = (href) => opened.push(href);
  const beforeOpening = requests.length;
  await openProposalTab();
  const before = shown();
  await act(() => buttonLabelled("塩を減らす")?.onPress());
  await app.unmount();
  assert.deepEqual([before, opened, requests.length - beforeOpening], [{ form: false, pending: true }, ["/tabs/recipe/proposal/7"], 0]);
});

test("返事待ちの提案が無ければ、入力欄を出す", async () => {
  const { app } = await openRecipeScreen(() => arrangement(null));
  await openProposalTab();
  const state = shown();
  await app.unmount();
  assert.deepEqual(state, { form: true, pending: false });
});

test("自分のレシピでなければ、入力欄を出さない", async () => {
  const { app } = await openRecipeScreen(() => arrangement(null, { permissions: { admin: false, push: true, pull: true, member: true } }));
  await openProposalTab();
  const state = shown();
  await app.unmount();
  assert.deepEqual(state, { form: false, pending: false });
});

test("送ったあとは、返事待ちの提案に変わる", async () => {
  const { app } = await openRecipeScreen(({ path }) => (path === CREATE ? { status: 201, json: { data: proposal } } : arrangement(null)));
  await openProposalTab();
  await send();
  const state = shown();
  await app.unmount();
  assert.deepEqual(state, { form: false, pending: true });
});

test("ほかの端末から先に出していて断られたら、返事待ちの提案を読み直す", async () => {
  let isSentElsewhere = false;
  const { app } = await openRecipeScreen(({ path }) => {
    if (path !== CREATE) return arrangement(isSentElsewhere ? proposal : null);
    isSentElsewhere = true;
    return { status: 409, json: { error: "このアレンジからの提案は、もう返事待ちです。見送ると、新しく出せます" } };
  });
  await openProposalTab();
  await send();
  const state = shown();
  await app.unmount();
  assert.deepEqual(state, { form: false, pending: true });
});

test("読み直せなかったときは、書いた提案を残して入力欄を出し続ける", async () => {
  let isRefused = false;
  const { app } = await openRecipeScreen(({ path }) => {
    if (path === CREATE) isRefused = true;
    return isRefused ? { status: path === CREATE ? 409 : 500, json: { error: "x" } } : arrangement(null);
  });
  await openProposalTab();
  await send();
  const [state, title] = [shown(), inputWithPlaceholder("何を変えましたか？")?.value];
  await app.unmount();
  assert.deepEqual([state, title], [{ form: true, pending: false }, "塩を減らす"]);
});

test("書きかけの提案は、ほかのタブに移ると消える", async () => {
  const { app } = await openRecipeScreen(() => arrangement(null));
  await openProposalTab();
  await act(() => inputWithPlaceholder("何を変えましたか？").onChangeText("塩を減らす"));
  await act(() => buttonLabelled("変更履歴").onPress());
  await openProposalTab();
  const title = inputWithPlaceholder("何を変えましたか？").value;
  await app.unmount();
  assert.equal(title, "");
});
