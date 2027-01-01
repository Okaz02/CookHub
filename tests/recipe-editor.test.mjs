import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, createTestStack, inputWithPlaceholder, loadFromApp, mount, mountedProps, platform, React, serveApi } from "./support/app-harness.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const recipe = (id, title, visibility) => ({
  id, title, description: "", thumbnail: null, servings: 2, tools: [], visibility, commit_message: "", expected_head: `${id}-head`,
  ingredients: [{ id: `${id}-i1`, name: `${title}の材料`, amount: "1個", registered: false }],
  steps: [{ id: `${id}-s1`, body: `${title}の手順`, image_url: null }],
});
const PRIVATE_RECIPE = recipe("aaa", "秘伝のたれ", "private");
const OTHER_RECIPE = recipe("bbb", "共有カレー", "public");
const CHANGE_NOTE = "味を調えた";
const SAVED_OTHER_RECIPE = { ...OTHER_RECIPE, visibility: null, commit_message: CHANGE_NOTE, ingredients: OTHER_RECIPE.ingredients.map(({ id, name, amount }) => ({ id, name, amount })) };
const ANOTHER_PRIVATE_RECIPE = recipe("ccc", "家族だけのレシピ", "private");
const SHARED_RECIPE = recipe("ddd", "人から編集を頼まれたレシピ", null);
const THREE_ROW_RECIPE = {
  ...recipe("eee", "材料と手順が三つずつのレシピ", "private"),
  ingredients: [["i1", "塩", "1g"], ["i2", "砂糖", "2g"], ["i3", "酢", "3g"]].map(([id, name, amount]) => ({ id, name, amount, registered: false })),
  steps: [["s1", "切る"], ["s2", "煮る"], ["s3", "盛る"]].map(([id, body]) => ({ id, body, image_url: null })),
};
const CHANGED_REASON = "このレシピは、開いたあとに変更されています。最新の内容を確かめてから、もう一度保存してください";

const KEN = { user_id: 2, username: "ken", avatar_url: null };
const AYA = { user_id: 3, username: "aya", avatar_url: null };
const SOTA = { user_id: 4, username: "sota", avatar_url: null };

async function openEditor(firstParams, { recognize = () => ({ registered: false }), savedMembers = [], followedUsers = [], refusal } = {}) {
  platform.toasts.length = 0;
  const openedPages = [];
  const savedRecipes = new Map([PRIVATE_RECIPE, OTHER_RECIPE, ANOTHER_PRIVATE_RECIPE, SHARED_RECIPE, THREE_ROW_RECIPE].map((savedRecipe) => [`/api/recipes/${savedRecipe.id}/edit`, savedRecipe]));
  const requests = serveApi((request) => {
    const { method, path } = request;
    if (method === refusal?.method) return { status: 409, json: { error: refusal.reason } };
    if (path.endsWith("/collaborators")) return { json: { data: { collaborators: savedMembers, followed_users: followedUsers } } };
    if (path.endsWith("/following")) return { json: { data: followedUsers } };
    if (path === "/api/recipes/ingredients") return { json: { data: recognize(request) } };
    if (path === "/api/accounts/session") return { json: { user_id: 1, username: "mika", avatar_url: null } };
    if (method === "PUT") {
      const { expected_head: latestHead = null } = savedRecipes.get(`/api/recipes/${request.body.id}/edit`) ?? {};
      return request.body.expected_head === latestHead ? { json: { data: { id: "saved" } } } : { status: 409, json: { error: CHANGED_REASON } };
    }
    return { json: { data: savedRecipes.get(path) ?? [] } };
  });
  Object.assign(platform.router, { push: (page) => openedPages.push(page), dismissTo() {} });
  const stack = createTestStack({ index: () => null, write: loadFromApp("app/tabs/post/write.tsx").default }, "index");
  const { AuthGate } = loadFromApp("components/user/AuthGate.tsx");
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(AuthGate, null, React.createElement(stack.TestStack))));
  await act(() => stack.dispatch("PUSH", "write", firstParams));
  return {
    app,
    openedPages,
    memberRequests: () => requests.filter(({ method, path }) => method !== "GET" && path.includes("/collaborators")).map(({ method, path, body }) => [method, path, body]),
    savedTimes: () => requests.filter(({ method }) => method === "PUT").length,
    followingRequestCount: () => requests.filter(({ path }) => path.endsWith("/following")).length,
    shownNotices: () => platform.toasts.map(({ message, description }) => [message, description]),
    changeOnServer: (changedRecipe) => savedRecipes.set(`/api/recipes/${changedRecipe.id}/edit`, changedRecipe),
    // From another tab the router turns a push into NAVIGATE, which keeps the mounted editor and only changes its id.
    openFromAnotherTab: (id) => act(() => stack.dispatch("NAVIGATE", "write", { id })),
    save: async (changeNote = CHANGE_NOTE) => {
      await act(() => inputWithPlaceholder("手順を修正").onChangeText(changeNote));
      await act(() => buttonLabelled("保存する").onPress());
      return requests.findLast(({ method }) => method === "PUT")?.body;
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
  assert.equal(saved.visibility, null);
});

test("公開・非公開は、切り替えたときだけ送る", async () => {
  const editor = await openEditor({ id: PRIVATE_RECIPE.id });
  const savedAsItWas = await editor.save();
  await act(() => mountedProps("Switch")[0].onValueChange(true));
  const savedAfterSwitching = await editor.save();
  await editor.app.unmount();
  assert.deepEqual([savedAsItWas.visibility, savedAfterSwitching.visibility], [null, "public"]);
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

test("ほかの画面から戻っても、並べ替えた材料と外したメンバーは元に戻らない", async () => {
  const editor = await openEditor({ id: PRIVATE_RECIPE.id }, { savedMembers: [{ ...KEN, role: "viewer" }] });
  await act(() => buttonLabelled("材料を追加").onPress());
  await act(() => inputWithPlaceholder("材料名").onChangeText("あとから足した塩"));
  await act(() => platform.leaveAndComeBack());
  await act(() => mountedProps("Pressable").find(({ accessibilityLabel }) => accessibilityLabel === "下へ").onPress());
  await act(() => buttonLabelled("kenさんを外す").onPress());
  await act(() => platform.leaveAndComeBack());
  const saved = await editor.save();
  await editor.app.unmount();
  assert.deepEqual(saved.ingredients.map(({ name }) => name), ["あとから足した塩", "秘伝のたれの材料"]);
  assert.deepEqual(editor.memberRequests(), [["DELETE", "/api/recipes/saved/collaborators/2", undefined]]);
});

// A moved row keeps its buttons, so they are found by where the row was at first. Ingredients come before steps.
const rowButton = (label, rowAtFirst) => mountedProps("Pressable").filter(({ accessibilityLabel }) => accessibilityLabel === label)[rowAtFirst];

for (const [listName, firstRow, rowsLeft] of [
  ["ingredients", 0, [{ id: "i2", name: "砂糖", amount: "2g" }, { id: "i1", name: "塩", amount: "1g" }]],
  ["steps", 3, [{ id: "s2", body: "煮る", image_url: null }, { id: "s1", body: "切る", image_url: null }]],
]) {
  test(`行は「上へ」「下へ」で並べ替え、「削除」で消す。端の行は外へ動かせない（${listName}）`, async () => {
    const editor = await openEditor({ id: THREE_ROW_RECIPE.id });
    const press = (label, rowAtFirst) => act(() => rowButton(label, firstRow + rowAtFirst).onPress());
    const rowsThatCannot = (label) => [0, 1, 2].filter((rowAtFirst) => rowButton(label, firstRow + rowAtFirst).disabled);
    const atFirst = [rowsThatCannot("上へ"), rowsThatCannot("下へ")];
    await press("下へ", 0);
    await press("上へ", 2);
    const afterMoving = [rowsThatCannot("上へ"), rowsThatCannot("下へ")];
    await press("削除", 2);
    const saved = await editor.save();
    await editor.app.unmount();
    assert.deepEqual([atFirst, afterMoving], [[[0], [2]], [[1], [0]]]);
    assert.deepEqual(saved[listName], rowsLeft);
  });
}

const changedRecipe = {
  ...PRIVATE_RECIPE,
  title: "ほかの人が変えた題名",
  ingredients: [...PRIVATE_RECIPE.ingredients, { id: "aaa-i2", name: "ほかの人が足したバター", amount: "10g", registered: false }],
  steps: [{ id: "aaa-s1", body: "ほかの人が変えた手順", image_url: null }],
  expected_head: "aaa-head-2",
};

test("何も直していなければ、ほかの画面から戻ったときに最新のレシピになる", async () => {
  const editor = await openEditor({ id: PRIVATE_RECIPE.id });
  editor.changeOnServer(changedRecipe);
  await act(() => platform.leaveAndComeBack());
  const shownTitle = inputWithPlaceholder("我が家の煮込みハンバーグ").value;
  await act(() => inputWithPlaceholder("手順を入力").onChangeText("自分が変えた手順"));
  const saved = await editor.save();
  await editor.app.unmount();
  assert.deepEqual([shownTitle, saved.ingredients.map(({ name }) => name), saved.expected_head], [changedRecipe.title, ["秘伝のたれの材料", "ほかの人が足したバター"], changedRecipe.expected_head]);
  assert.deepEqual(editor.shownNotices(), []);
});

test("直しているあいだにほかの人が変えたら、保存する前に知らせ、直していない項目だけを最新にする", async () => {
  const editor = await openEditor({ id: PRIVATE_RECIPE.id });
  await act(() => inputWithPlaceholder("手順を入力").onChangeText("自分が変えた手順"));
  editor.changeOnServer(changedRecipe);
  await act(() => platform.leaveAndComeBack());
  await editor.save();
  const notices = editor.shownNotices();
  const shownTitle = inputWithPlaceholder("我が家の煮込みハンバーグ").value;
  const saved = await editor.save();
  await editor.app.unmount();
  assert.deepEqual(notices, [["編集中に、このレシピが変更されました。", "直していない項目は最新にしました。もう一度保存すると、直した項目は今の入力で上書きします。"]]);
  assert.equal(shownTitle, changedRecipe.title);
  assert.deepEqual([saved.title, saved.steps[0].body, saved.commit_message, saved.expected_head], [changedRecipe.title, "自分が変えた手順", CHANGE_NOTE, changedRecipe.expected_head]);
  assert.deepEqual(editor.openedPages, ["/tabs/recipe/saved"]);
});

test("ほかの人の変更ではない理由で断られたときは、その理由を出す", async () => {
  const reason = "このレシピのほかの保存が終わっていません。少し待ってからもう一度お試しください";
  const editor = await openEditor({ id: PRIVATE_RECIPE.id }, { refusal: { method: "PUT", reason } });
  await editor.save();
  await editor.app.unmount();
  assert.deepEqual(editor.shownNotices(), [["レシピを保存できませんでした。", reason]]);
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

const chooseRole = (roleLabel, rowIndex) => act(() => mountedProps("Pressable").filter(({ accessibilityRole, children }) => accessibilityRole === "radio" && children.props.children === roleLabel)[rowIndex].onPress());

test("新しいレシピで選んだメンバーは、レシピを保存したあとに追加する", async () => {
  const editor = await openEditor(undefined, { followedUsers: [KEN] });
  await act(() => inputWithPlaceholder("我が家の煮込みハンバーグ").onChangeText("カレー"));
  await act(() => mountedProps("Switch")[0].onValueChange(false));
  await act(() => buttonLabelled("ken").onPress());
  const sentBeforeSaving = editor.memberRequests();
  const saved = await editor.save();
  await editor.app.unmount();
  assert.deepEqual([sentBeforeSaving, saved.members, saved.visibility], [[], undefined, "private"]);
  assert.deepEqual(editor.memberRequests(), [["POST", "/api/recipes/saved/collaborators", { username: "ken", role: "viewer" }]]);
});

test("続けて押しても、押したあとに並び直した別の人は選ばない", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const editor = await openEditor(undefined, { followedUsers: [KEN, AYA] });
  const chosen = () => [KEN, AYA].map(({ username }) => username).filter((username) => buttonLabelled(`${username}さんを外す`));
  await act(() => void buttonLabelled("ken").onPress());
  await act(() => void buttonLabelled("aya").onPress());
  const chosenByDoubleTap = chosen();
  await act(() => t.mock.timers.tick(500));
  await act(() => void buttonLabelled("aya").onPress());
  const chosenLater = chosen();
  await editor.app.unmount();
  assert.deepEqual([chosenByDoubleTap, chosenLater], [["ken"], ["ken", "aya"]]);
});

test("レシピを編集するときは、フォロー中の人をメンバーと一緒に受け取る", async () => {
  const editor = await openEditor({ id: PRIVATE_RECIPE.id }, { followedUsers: [KEN] });
  const suggestedUser = buttonLabelled("ken");
  await editor.app.unmount();
  assert.ok(suggestedUser);
  assert.equal(editor.followingRequestCount(), 0);
});

test("メンバーは、変えた人の分だけを保存のときに送る", async () => {
  const editor = await openEditor({ id: PRIVATE_RECIPE.id }, { savedMembers: [{ ...KEN, role: "viewer" }, { ...AYA, role: "editor" }, { ...SOTA, role: "viewer" }] });
  await chooseRole("一緒に作る", 0);
  await act(() => buttonLabelled("ayaさんを外す").onPress());
  const sentBeforeSaving = editor.memberRequests();
  await editor.save();
  await editor.app.unmount();
  assert.deepEqual(sentBeforeSaving, []);
  assert.deepEqual(editor.memberRequests(), [
    ["DELETE", "/api/recipes/saved/collaborators/3", undefined],
    ["PATCH", "/api/recipes/saved/collaborators/2", { role: "editor" }],
  ]);
});

test("メンバーを保存できなかったときは理由を出し、同じレシピをもう一度作らせない", async () => {
  const editor = await openEditor(undefined, { followedUsers: [KEN], refusal: { method: "POST", reason: "ken さんは既にメンバーです" } });
  await act(() => inputWithPlaceholder("我が家の煮込みハンバーグ").onChangeText("カレー"));
  await act(() => buttonLabelled("ken").onPress());
  await editor.save();
  await editor.app.unmount();
  assert.deepEqual(editor.shownNotices(), [["メンバーを保存できませんでした。", "ken さんは既にメンバーです"]]);
  assert.deepEqual([editor.savedTimes(), editor.openedPages], [1, ["/tabs/recipe/saved"]]);
});

test("オーナーでない人の編集画面には、公開とメンバーの設定を出さない", async () => {
  const editor = await openEditor({ id: SHARED_RECIPE.id }, { savedMembers: [{ ...KEN, role: "editor" }] });
  const isShown = [mountedProps("Switch").length > 0, inputWithPlaceholder("ユーザー名で探す") !== undefined, buttonLabelled("kenさんを外す") !== undefined];
  await editor.save();
  await editor.app.unmount();
  assert.deepEqual([isShown, editor.memberRequests()], [[false, false, false], []]);
});

test("材料と単位は、候補を選ばなくても入力した文字から認識する", async () => {
  const editor = await openEditor({ id: PRIVATE_RECIPE.id }, { recognize: ({ searchParams }) => ({ registered: searchParams.get("q") === "玉ねぎ" }) });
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

test("「登録済み」は、名前の前後に空白を足しただけなら消えない", async () => {
  const editor = await openEditor({ id: PRIVATE_RECIPE.id }, { recognize: () => ({ registered: true }) });
  const isRegistered = () => mountedProps("Icon").some(({ accessibilityLabel }) => accessibilityLabel === "登録済み");
  await act(() => inputWithPlaceholder("材料名").onChangeText("玉ねぎ"));
  await act(() => new Promise((resolve) => { setTimeout(resolve, 350); }));
  await act(() => inputWithPlaceholder("材料名").onChangeText("玉ねぎ "));
  const withSpace = isRegistered();
  await act(() => inputWithPlaceholder("材料名").onChangeText("玉ねぎ 大"));
  const withAnotherWord = isRegistered();
  await editor.app.unmount();
  assert.deepEqual([withSpace, withAnotherWord], [true, false]);
});

test("材料名を調べているあいだに書いた分量は、答えが届いても残る", async () => {
  const editor = await openEditor({ id: PRIVATE_RECIPE.id }, { recognize: () => ({ registered: true }) });
  await act(() => inputWithPlaceholder("材料名").onChangeText("玉ねぎ"));
  await act(() => inputWithPlaceholder("200g、大さじ1").onChangeText("3個"));
  await act(() => new Promise((resolve) => { setTimeout(resolve, 350); }));
  const saved = await editor.save();
  await editor.app.unmount();
  assert.deepEqual([saved.ingredients[0].name, saved.ingredients[0].amount], ["玉ねぎ", "3個"]);
});

test("材料名を調べているあいだに並べ替えても、「登録済み」は書いた材料に付く", async () => {
  const editor = await openEditor({ id: THREE_ROW_RECIPE.id }, { recognize: () => ({ registered: true }) });
  await act(() => mountedProps("TextInput").find(({ value }) => value === "塩").onChangeText("玉ねぎ"));
  await act(() => rowButton("下へ", 0).onPress());
  await act(() => new Promise((resolve) => { setTimeout(resolve, 350); }));
  const markedBoxes = mountedProps("View").filter(({ children }) => Array.isArray(children) && children.some((child) => child?.props?.isRegistered));
  const markedNames = markedBoxes.map(({ children }) => children.find((child) => child?.props?.placeholder === "材料名").props.value);
  const saved = await editor.save();
  await editor.app.unmount();
  assert.deepEqual(markedNames, ["玉ねぎ"]);
  assert.deepEqual(saved.ingredients.map(({ name, amount }) => [name, amount]), [["砂糖", "2g"], ["玉ねぎ", "1g"], ["酢", "3g"]]);
});
