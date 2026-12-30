import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, inputWithPlaceholder, loadFromApp, mount, platform, React, serveApi } from "./support/app-harness.mjs";

const { ProposeForm } = loadFromApp("components/proposal/ProposeForm.tsx");
const MINE = "/api/recipes/pull-requests/mine";
const CREATE = "/api/recipes/s/pull-request/create";

const proposal = (fields) => ({
  id: 7, title: "塩を減らす", content: null, status: "open", source_recipe_id: "s", target_recipe_id: "t", source_title: "減塩版", target_title: "カレー",
  merged_commit_hash: null, created_at: "2026-12-01T00:00:00Z", merged_at: null, closed_at: null, proposer: { user_id: 9, username: "mika", avatar_url: null }, ...fields,
});

async function openForm(answerFor) {
  const requests = serveApi(answerFor);
  const app = await mount(React.createElement(ProposeForm, { recipeId: "s", parentRecipe: { owner: { username: "ken" } }, accessToken: "t" }));
  return { app, requests };
}

const shown = () => ({ form: buttonLabelled("提案を送る") !== undefined, pending: buttonLabelled("塩を減らす") !== undefined });

async function send() {
  await act(() => inputWithPlaceholder("何を変えましたか？").onChangeText("塩を減らす"));
  await act(() => buttonLabelled("提案を送る").onPress());
}

test("返事待ちの提案があるアレンジでは、入力欄の代わりにその提案を出す", async () => {
  const { app } = await openForm(({ path }) => (path === MINE ? { json: { data: [proposal({ id: 8, title: "別の提案", source_recipe_id: "other" }), proposal()] } } : undefined));
  const opened = [];
  platform.router.push = (href) => opened.push(href);
  const before = shown();
  await act(() => buttonLabelled("塩を減らす")?.onPress());
  await app.unmount();
  assert.deepEqual([before, opened], [{ form: false, pending: true }, ["/tabs/recipe/proposal/7"]]);
});

test("ほかのアレンジの提案や、返事の済んだ提案だけなら、入力欄を出す", async () => {
  const { app } = await openForm(({ path }) => (path === MINE ? { json: { data: [proposal({ source_recipe_id: "other" }), proposal({ status: "closed" }), proposal({ status: "merged" }), proposal({ source_recipe_id: null })] } } : undefined));
  const state = shown();
  await app.unmount();
  assert.deepEqual(state, { form: true, pending: false });
});

test("確かめ終わるまでは入力欄を出さず、確かめられなければ出す", async () => {
  let answer;
  const { app } = await openForm(() => new Promise((resolve) => (answer = resolve)));
  const waiting = shown();
  await act(() => answer?.({ status: 500, json: { error: "x" } }));
  const failed = shown();
  await app.unmount();
  assert.deepEqual([waiting.form, failed.form], [false, true]);
});

test("送ったあとは、返事待ちの提案に変わる", async () => {
  const { app } = await openForm(({ path }) => (path === CREATE ? { status: 201, json: { data: proposal() } } : { json: { data: [] } }));
  await send();
  const state = shown();
  await app.unmount();
  assert.deepEqual(state, { form: false, pending: true });
});

test("ほかの端末から先に出していて断られたら、返事待ちの提案を読み直す", async () => {
  let isSentElsewhere = false;
  const { app } = await openForm(({ path }) => {
    if (path !== CREATE) return { json: { data: isSentElsewhere ? [proposal()] : [] } };
    isSentElsewhere = true;
    return { status: 409, json: { error: "このアレンジからの提案は、もう返事待ちです。見送ると、新しく出せます" } };
  });
  await send();
  const state = shown();
  await app.unmount();
  assert.deepEqual(state, { form: false, pending: true });
});
