import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, createTestStack, inputWithPlaceholder, loadFromApp, mount, mountedProps, platform, React, requireFromApp, serveApi } from "./support/app-harness.mjs";
import { openRecipeScreen, OTHER_USER, proposalDetail, recipePage } from "./support/recipe-screen.mjs";

const { AuthProvider } = loadFromApp("context/AuthContext.tsx");
const { AuthGate } = loadFromApp("components/user/AuthGate.tsx");
const ACCOUNT = { user_id: 1, username: "mika", avatar_url: null };
const TOOL_PLACEHOLDER = "IH、フライパン、電子レンジ など";

async function open(screen, answerFor = () => undefined) {
  platform.toasts.length = 0;
  Object.assign(platform.router, { push() {}, dismissTo() {} });
  const requests = serveApi((request) => (request.path === "/api/accounts/session" ? { json: ACCOUNT } : (answerFor(request) ?? { json: { data: [] } })));
  const app = await mount(React.createElement(AuthProvider, null, React.createElement(AuthGate, null, screen)));
  return { app, requests };
}

const type = (placeholder, text) => act(() => inputWithPlaceholder(placeholder).onChangeText(text));
const limitOf = (placeholder) => inputWithPlaceholder(placeholder).maxLength;

test("レシピの入力欄は、API が受け付ける長さで止まる", async () => {
  const { app } = await open(React.createElement(loadFromApp("app/tabs/post/write.tsx").default));
  const limits = Object.fromEntries(["我が家の煮込みハンバーグ", "このレシピのこだわりやポイント", "材料名", "大さじ1", TOOL_PLACEHOLDER, "手順を入力", "はじめての版"].map((placeholder) => [placeholder, limitOf(placeholder)]));
  await app.unmount();
  assert.deepEqual(limits, { 我が家の煮込みハンバーグ: 255, このレシピのこだわりやポイント: 21845, 材料名: 255, 大さじ1: 50, [TOOL_PLACEHOLDER]: 100, 手順を入力: 21845, はじめての版: 255 });
});

test("提案と検索の入力欄は、API が受け付ける長さで止まる", async () => {
  const { SearchInput } = loadFromApp("components/ui/SearchInput.tsx");
  const search = await open(React.createElement(SearchInput, { icon: "search", placeholder: "探す" }));
  const searchLimit = limitOf("探す");
  await search.app.unmount();
  const recipe = await openRecipeScreen(() => ({
    json: { data: recipePage({ permissions: { admin: true, push: true, pull: true, member: true }, is_fork: true, parent: { id: "t", title: "元", owner: OTHER_USER } }) },
  }));
  await act(() => buttonLabelled("提案").onPress());
  const proposalLimits = ["何を変えましたか？", "なぜ変えましたか？（任意）"].map(limitOf);
  await recipe.app.unmount();
  assert.deepEqual([...proposalLimits, searchLimit], [255, 21845, 100]);
});

test("器具は30個まで選べて、それ以上は入力できない", async () => {
  const { FormProvider, useForm } = requireFromApp("react-hook-form");
  const { TagInput } = loadFromApp("components/form/TagInput.tsx");
  const Form = ({ count }) => {
    const form = useForm({ defaultValues: { tools: Array.from({ length: count }, (_, index) => `器具${index}`) } });
    return React.createElement(FormProvider, form, React.createElement(TagInput, { typedText: "", onChangeTypedText() {}, placeholder: "器具" }));
  };
  const editable = [];
  for (const count of [29, 30]) {
    const { app } = await open(React.createElement(Form, { count }), ({ path }) => (path === "/api/recipes/setup-tags" ? { json: { data: [{ name: "鍋", count: 1 }] } } : undefined));
    await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
    editable.push([mountedProps("TextInput")[0].editable !== false, buttonLabelled("鍋") !== undefined]);
    await app.unmount();
  }
  assert.deepEqual(editable, [[true, true], [false, false]]);
});

test("API の列に入らない大きな分量は、送る前に理由を出す", async () => {
  for (const [amount, isSent] of [["99999999.99g", true], ["100000000g", false], ["1/0", false]]) {
    const { app, requests } = await open(React.createElement(loadFromApp("app/tabs/post/write.tsx").default), ({ method }) => (method === "PUT" ? { json: { data: { id: "saved" } } } : undefined));
    await type("我が家の煮込みハンバーグ", "カレー");
    await type("材料名", "水");
    await type("大さじ1", amount);
    await type("はじめての版", "はじめて書いた");
    await act(() => buttonLabelled("保存する").onPress());
    const messages = platform.toasts.map(({ message }) => message);
    await app.unmount();
    assert.deepEqual([requests.some(({ method }) => method === "PUT"), messages], isSent ? [true, []] : [false, ["材料の分量に使えない数があります。"]], amount);
  }
});

test("作った報告のひとことは、API が受け付ける長さで止まる", async () => {
  const { app } = await openRecipeScreen(({ path }) => ({ json: { data: path.endsWith("/cooking-reports") ? [] : recipePage() } }));
  await act(() => buttonLabelled("作った報告").onPress());
  const limit = limitOf("じゃがいもが甘くて、家族に好評でした");
  await app.unmount();
  assert.equal(limit, 500);
});

test("提案へのコメントは、API が受け付ける長さで止まる", async () => {
  const stack = createTestStack({ proposal: loadFromApp("app/tabs/(opened)/recipe/proposal/[prId].tsx").default }, "proposal", { prId: "1" });
  const { app } = await open(React.createElement(stack.TestStack), () => ({ json: { data: proposalDetail() } }));
  const limit = limitOf("例）砂糖はそのままにしてくれたら取り込みます");
  await app.unmount();
  assert.equal(limit, 2000);
});

async function openRecipeWithLines(count) {
  const recipe = {
    id: "r", title: "カレー", description: "", thumbnail: null, servings: 2, tools: [], visibility: "public", commit_message: "",
    ingredients: Array.from({ length: count }, (_, index) => ({ id: `i${index}`, name: `材料${index}`, amount: "", registered: false })),
    steps: Array.from({ length: count }, (_, index) => ({ id: `s${index}`, body: `手順${index}`, image_url: null })),
  };
  const stack = createTestStack({ write: loadFromApp("app/tabs/post/write.tsx").default }, "write", { id: "r" });
  return open(React.createElement(stack.TestStack), ({ method, path }) => {
    if (method === "PUT") return { json: { data: { id: "r" } } };
    if (path.endsWith("/collaborators")) return { json: { data: { collaborators: [], followed_users: [] } } };
    return path.endsWith("/edit") ? { json: { data: recipe } } : undefined;
  });
}

test("材料と手順は、それぞれ200行まで足せる", async () => {
  const { app } = await openRecipeWithLines(199);
  const isAddable = () => ["材料を追加", "手順を追加"].map((label) => buttonLabelled(label)?.disabled === false);
  const before = isAddable();
  await act(() => buttonLabelled("材料を追加").onPress());
  await act(() => buttonLabelled("手順を追加").onPress());
  const after = isAddable();
  const areLimitsShown = ["材料は200行まで", "手順は200行まで"].map((label) => buttonLabelled(label)?.disabled === true);
  await app.unmount();
  assert.deepEqual({ before, after, areLimitsShown }, { before: [true, true], after: [false, false], areLimitsShown: [true, true] });
});

test("200行を超えて保存されている昔のレシピは、送る前に理由を出す", async () => {
  for (const [count, isSent] of [[200, true], [201, false]]) {
    const { app, requests } = await openRecipeWithLines(count);
    await type("手順を修正", "行を減らした");
    await act(() => buttonLabelled("保存する").onPress());
    const messages = platform.toasts.map(({ message }) => message);
    await app.unmount();
    assert.deepEqual([requests.some(({ method }) => method === "PUT"), messages], isSent ? [true, []] : [false, ["材料は200行までにしてください。"]]);
  }
});
