import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, createTestStack, inputWithPlaceholder, loadFromApp, mount, mountedProps, platform, React, serveApi } from "./support/app-harness.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const recipe = (id, title, visibility) => ({
  id, title, description: "", thumbnail: null, servings: 2, tools: [], visibility, commit_message: "",
  ingredients: [{ id: `${id}-i1`, name: `${title}の材料`, amount: "1個", registered: false }],
  steps: [{ id: `${id}-s1`, body: `${title}の手順`, image_url: null }],
});
const PRIVATE_RECIPE = recipe("aaa", "秘伝のたれ", "private");
const OTHER_RECIPE = recipe("bbb", "共有カレー", "public");
const CHANGE_NOTE = "味を調えた";
const SAVED_OTHER_RECIPE = { ...OTHER_RECIPE, commit_message: CHANGE_NOTE, ingredients: OTHER_RECIPE.ingredients.map(({ id, name, amount }) => ({ id, name, amount })) };
const ANOTHER_PRIVATE_RECIPE = recipe("ccc", "家族だけのレシピ", "private");

async function openEditor(firstParams, recognize = () => ({ registered: false })) {
  platform.toasts.length = 0;
  const requests = serveApi((request) => {
    const { method, path } = request;
    if (path === "/api/recipes/ingredients") return { json: { data: recognize(request) } };
    if (path === "/api/accounts/session") return { json: { user_id: 1, username: "mika", avatar_url: null } };
    if (method === "PUT") return { json: { data: { id: "saved" } } };
    const opened = [PRIVATE_RECIPE, OTHER_RECIPE, ANOTHER_PRIVATE_RECIPE].find(({ id }) => path === `/api/recipes/${id}/edit`);
    return { json: { data: opened ?? [] } };
  });
  Object.assign(platform.router, { push() {}, dismissTo() {} });
  const stack = createTestStack({ index: () => null, write: loadFromApp("app/tabs/post/write.tsx").default }, "index");
  const { AuthGate } = loadFromApp("components/user/AuthGate.tsx");
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(AuthGate, null, React.createElement(stack.TestStack))));
  await act(() => stack.dispatch("PUSH", "write", firstParams));
  return {
    app,
    // From another tab the router turns a push into NAVIGATE, which keeps the mounted editor and only changes its id.
    openFromAnotherTab: (id) => act(() => stack.dispatch("NAVIGATE", "write", { id })),
    save: async (changeNote = CHANGE_NOTE) => {
      await act(() => inputWithPlaceholder("手順を修正").onChangeText(changeNote));
      await act(() => buttonLabelled("保存する").onPress());
      return requests.find(({ method }) => method === "PUT")?.body;
    },
  };
}

test("保存していない非公開レシピの編集は、続けて開いた別のレシピに混ざらない", async () => {
  const editor = await openEditor({ id: PRIVATE_RECIPE.id });
  await act(() => inputWithPlaceholder("材料名").onChangeText("秘密の隠し味"));
  await act(() => inputWithPlaceholder("我が家の煮込みハンバーグ").onChangeText("だれにも見せないたれ"));
  await act(() => inputWithPlaceholder("IH、フライパン、電子レンジ など").onChangeText("秘密の道具"));
  await editor.openFromAnotherTab(OTHER_RECIPE.id);
  const saved = await editor.save();
  await editor.app.unmount();
  assert.deepEqual(saved, SAVED_OTHER_RECIPE);
});

test("保存していない公開への切り替えは、続けて開いた非公開レシピに引き継がれない", async () => {
  const editor = await openEditor({ id: PRIVATE_RECIPE.id });
  await act(() => mountedProps("Switch")[0].onValueChange(true));
  await editor.openFromAnotherTab(ANOTHER_PRIVATE_RECIPE.id);
  const saved = await editor.save();
  await editor.app.unmount();
  assert.equal(saved.visibility, "private");
});

test("書きかけの新しいレシピは、続けて開いた既存のレシピに混ざらない", async () => {
  const editor = await openEditor(undefined);
  await act(() => inputWithPlaceholder("材料名").onChangeText("書きかけの材料"));
  await editor.openFromAnotherTab(OTHER_RECIPE.id);
  const saved = await editor.save();
  await editor.app.unmount();
  assert.deepEqual(saved, SAVED_OTHER_RECIPE);
});

test("同じレシピを開き直したときは、保存していない編集を残す", async () => {
  const editor = await openEditor({ id: PRIVATE_RECIPE.id });
  await act(() => inputWithPlaceholder("材料名").onChangeText("書きかけの材料"));
  await editor.openFromAnotherTab(PRIVATE_RECIPE.id);
  const saved = await editor.save();
  await editor.app.unmount();
  assert.equal(saved.ingredients[0].name, "書きかけの材料");
});

test("変更メモを書かないと保存できない", async () => {
  const editor = await openEditor({ id: OTHER_RECIPE.id });
  const savedWithoutNote = [await editor.save(""), await editor.save("  ")];
  const messages = platform.toasts.map(({ message }) => message);
  const savedWithNote = await editor.save();
  await editor.app.unmount();
  assert.deepEqual(savedWithoutNote, [undefined, undefined]);
  assert.deepEqual(messages, ["変更メモを入力してください。", "変更メモを入力してください。"]);
  assert.equal(savedWithNote.commit_message, CHANGE_NOTE);
});

test("公開の切り替えに合わせて、文字も変わる", async () => {
  const editor = await openEditor({ id: OTHER_RECIPE.id });
  const shownVisibility = () => mountedProps("Text").map(({ children }) => children).filter((text) => text === "公開" || text === "非公開");
  const before = shownVisibility();
  await act(() => mountedProps("Switch")[0].onValueChange(false));
  const after = shownVisibility();
  await editor.app.unmount();
  assert.deepEqual([before, after], [["公開"], ["非公開"]]);
});

test("材料と単位は、候補を選ばなくても入力した文字から認識する", async () => {
  const editor = await openEditor({ id: PRIVATE_RECIPE.id }, ({ searchParams }) => ({ registered: searchParams.get("q") === "玉ねぎ" }));
  const isRegistered = () => mountedProps("Icon").some(({ accessibilityLabel }) => accessibilityLabel === "登録済み");
  const typeName = async (name) => {
    await act(() => inputWithPlaceholder("材料名").onChangeText(name));
    const beforeAnswer = isRegistered();
    await act(() => new Promise((resolve) => { setTimeout(resolve, 350); }));
    return [beforeAnswer, isRegistered()];
  };
  const [known, unknown] = [await typeName("玉ねぎ"), await typeName("謎の粉")];
  await act(() => inputWithPlaceholder("200g、大さじ1").onChangeText("大匙2"));
  const chips = ["g", "大さじ", "個", "玉ねぎ"].filter((label) => buttonLabelled(label));
  const saved = await editor.save();
  await editor.app.unmount();
  assert.deepEqual([known, unknown, chips], [[false, true], [false, false], []]);
  assert.deepEqual([saved.ingredients[0].name, saved.ingredients[0].amount], ["謎の粉", "大匙2"]);
});

test("材料名を調べているあいだに書いた分量は、答えが届いても残る", async () => {
  const editor = await openEditor({ id: PRIVATE_RECIPE.id }, () => ({ registered: true }));
  await act(() => inputWithPlaceholder("材料名").onChangeText("玉ねぎ"));
  await act(() => inputWithPlaceholder("200g、大さじ1").onChangeText("3個"));
  await act(() => new Promise((resolve) => { setTimeout(resolve, 350); }));
  const saved = await editor.save();
  await editor.app.unmount();
  assert.deepEqual([saved.ingredients[0].name, saved.ingredients[0].amount], ["玉ねぎ", "3個"]);
});
