import test from "node:test";
import assert from "node:assert/strict";
import { loadFromApp } from "./support/app-harness.mjs";

const {
  addTool,
  clampServings,
  filtersFromSearchUrlParams,
  formatGramsDelta,
  formatIngredientAmount,
  formatRecipeForSharing,
  formatRelativeTime,
  hasSameSetup,
  layoutFamilyTree,
} = loadFromApp("lib/recipe-format.ts");

test("入力中の器具名は、空白を除いて最後に加える", () => {
  assert.deepEqual(addTool(["鍋"], " フライパン "), ["鍋", "フライパン"]);
});

test("空の器具名と、もうある器具名は加えない", () => {
  assert.deepEqual(addTool(["鍋"], "  "), ["鍋"]);
  assert.deepEqual(addTool(["鍋"], "鍋 "), ["鍋"]);
});

test("分量は編集欄と同じ書き方で出す", () => {
  assert.equal(formatIngredientAmount({ amount: 200, unit: "g" }), "200g");
  assert.equal(formatIngredientAmount({ amount: 0.5, unit: "大さじ" }), "大さじ1/2");
  assert.equal(formatIngredientAmount({ amount: null, unit: "少々" }), "少々");
  assert.equal(formatIngredientAmount({ amount: null, unit: null }), "");
});

test("増減は符号を付け、丸めて0なら±0にする", () => {
  assert.equal(formatGramsDelta(1.25), "+1.3g");
  assert.equal(formatGramsDelta(-2), "−2g");
  assert.equal(formatGramsDelta(-0.04), "±0g");
});

test("過ぎた時間は、いちばん大きい単位だけで出す", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 11, 31) });
  const [minute, hour, day] = [60_000, 3_600_000, 86_400_000];
  const shown = [0, minute, hour - 1, hour, day - 1, day, 30 * day - 1, 30 * day, 365 * day - 1, 365 * day, 800 * day].map((elapsed) => formatRelativeTime(new Date(Date.now() - elapsed).toISOString()));
  assert.deepEqual(shown, ["たった今", "1分前", "59分前", "1時間前", "23時間前", "1日前", "29日前", "1か月前", "12か月前", "1年前", "2年前"]);
});

test("人数は1から99の整数に収める", () => {
  assert.deepEqual([0, 1, 2.6, 99, 100].map(clampServings), [1, 1, 3, 99, 99]);
});

test("検索のURLから条件を読み、読めない人数は使わない", () => {
  assert.deepEqual(filtersFromSearchUrlParams({ q: "煮物", tools: "鍋,,IH", servings: "4" }), { searchText: "煮物", tools: ["鍋", "IH"], servings: 4 });
  assert.equal(filtersFromSearchUrlParams({ servings: "abc" }).servings, null);
  assert.equal(filtersFromSearchUrlParams({ servings: "0" }).servings, null);
});

test("検索の URL は、器具の名前のカンマを残し、カンマ区切りの前の形も読む", () => {
  const toolsIn = (urlParams) => filtersFromSearchUrlParams(urlParams).tools;
  assert.deepEqual(toolsIn({ tool: "鍋,大" }), ["鍋,大"]);
  assert.deepEqual(toolsIn({ tool: ["鍋,大", "IH"] }), ["鍋,大", "IH"]);
  assert.deepEqual(toolsIn({ tools: "鍋,IH" }), ["鍋", "IH"]);
  assert.deepEqual(toolsIn({ tools: ["鍋,IH", "オーブン"] }), ["鍋", "IH", "オーブン"]);
  assert.deepEqual(toolsIn({ tool: ["IH", " "], tools: "鍋,IH" }), ["鍋", "IH"]);
  assert.deepEqual(toolsIn({}), []);
});

test("作る環境の比較は、器具の順番に左右されない", () => {
  const filters = { searchText: "", tools: ["鍋", "IH"], servings: 2 };
  assert.ok(hasSameSetup(filters, { ...filters, tools: ["IH", "鍋"] }));
  assert.ok(!hasSameSetup(filters, { ...filters, tools: ["鍋"] }));
  assert.ok(!hasSameSetup(filters, { ...filters, servings: 3 }));
});

test("共有用の文章に、材料・器具・手順・URLが入る", () => {
  const recipe = {
    title: "肉じゃが",
    description: null,
    servings: 2,
    tools: ["鍋"],
    ingredients: [{ name: "塩", amount: null, unit: null }, { name: "牛肉", amount: 200, unit: "g" }],
    steps: [{ body: "切る" }, { body: "煮る" }],
    changes_count: 3,
  };
  assert.equal(
    formatRecipeForSharing(recipe, "https://example.com/r1"),
    ["肉じゃが", "", "【材料（2人分）】", "・塩　適量", "・牛肉　200g", "", "【使うもの】", "鍋", "", "【作り方】", "1. 切る", "2. 煮る", "", "CookHubで3回の改良を重ねたレシピ: https://example.com/r1"].join("\n")
  );
});

test("家系図は、親が一覧にないレシピも一番上に並べる", () => {
  const layout = layoutFamilyTree([
    { id: "a", tree_parent_id: null },
    { id: "b", tree_parent_id: "a" },
    { id: "c", tree_parent_id: "hidden" },
  ]);
  assert.deepEqual(layout.nodes.map(({ node, depth }) => [node.id, depth]).sort(), [["a", 0], ["b", 1], ["c", 0]]);
  assert.deepEqual(layout.links, [{ parentId: "a", childIds: ["b"] }]);
  assert.deepEqual(layoutFamilyTree([]), { nodes: [], links: [], columnCount: 0, depthCount: 0 });
});
