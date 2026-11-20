import test from "node:test";
import assert from "node:assert/strict";
import {
  clampServings,
  feedAction,
  feedMessage,
  flattenFamilyTree,
  formatIngredientAmount,
  formatGrams,
  formatGramsDelta,
  formatRelativeTime,
  formatRecipeForSharing,
  formatSetup,
  isHttpUrl,
  layoutFamilyTree,
  moveItem,
  filtersFromParams,
  filtersToParams,
  filtersFromSetup,
  hasSameSetup,
  hasSearchCriteria,
  countFilters,
  EMPTY_FILTERS,
  groupMyRecipes,
  recipesForProfile,
} from "../src/lib/recipe-format.ts";
import {
  convertAmount,
  convertibleUnits,
  formatAmountText,
  formatAmountValue,
  parseAmountText,
  parseQuantity,
} from "../src/lib/units.ts";

test("分量の欄は数と単位に分けて読み取り、読めないものはそのまま残す", () => {
  assert.deepEqual(parseAmountText("大さじ1"), { amount: 1, unit: "大さじ" });
  assert.deepEqual(parseAmountText("大さじ 1と1/2"), { amount: 1.5, unit: "大さじ" });
  assert.deepEqual(parseAmountText("200g"), { amount: 200, unit: "g" });
  assert.deepEqual(parseAmountText("２００ ｇ"), { amount: 200, unit: "g" });
  assert.deepEqual(parseAmountText("1/2個"), { amount: 0.5, unit: "個" });
  assert.deepEqual(parseAmountText("3"), { amount: 3, unit: null });
  assert.deepEqual(parseAmountText("少々"), { amount: null, unit: "少々" });
  assert.deepEqual(parseAmountText("1〜2個"), { amount: null, unit: "1〜2個" });
  assert.deepEqual(parseAmountText("  "), { amount: null, unit: null });
});

test("分量の欄は保存した値から元の書き方に戻せる", () => {
  for (const text of ["大さじ1", "大さじ1と1/2", "200g", "1/2個", "12.5g", "少々", "3"]) {
    assert.equal(formatAmountText(parseAmountText(text)), text);
  }
  assert.equal(formatAmountText({ amount: 0.33, unit: "カップ" }), "カップ1/3");
});

test("分量の数は単位に合わせて、大さじや個は分数、gは小数で書く", () => {
  assert.equal(formatAmountValue(1.5, "大さじ"), "1と1/2");
  assert.equal(formatAmountValue(0.5, "個"), "1/2");
  assert.equal(formatAmountValue(0.5, "g"), "0.5");
  assert.equal(formatAmountValue(200, "g"), "200");
});

function node(id, treeParentId) {
  return { id, tree_parent_id: treeParentId };
}

test("投稿タブは公開中・非公開・共同編集中に分け、空の分類は出さない", () => {
  const own = [
    { id: 1, visibility: "public" },
    { id: 2, visibility: "private" },
    { id: 3, visibility: "public" },
  ];
  const groups = groupMyRecipes(own, []);
  assert.deepEqual(
    groups.map((group) => [group.title, group.recipes.map((recipe) => recipe.id), group.shared]),
    [
      ["公開中", [1, 3], false],
      ["非公開", [2], false],
    ]
  );
  assert.deepEqual(groupMyRecipes([], [{ id: 9, visibility: "private" }]).map((group) => group.title), ["共同編集中"]);
  assert.deepEqual(groupMyRecipes([], []), []);
});

test("プロフィールのレシピはオリジナル・アレンジ・いいね順で出し分ける", () => {
  const recipes = [
    { id: 1, is_fork: false, stars_count: 1 },
    { id: 2, is_fork: true, stars_count: 5 },
    { id: 3, is_fork: false, stars_count: 3 },
  ];
  const ids = (view) => recipesForProfile(view, recipes).map((recipe) => recipe.id);
  assert.deepEqual(ids("recipes"), [1, 3]);
  assert.deepEqual(ids("arrangements"), [2]);
  assert.deepEqual(ids("stars"), [2, 3, 1]);
  assert.deepEqual(recipes.map((recipe) => recipe.id), [1, 2, 3]);
});

test("人数は1〜99に収める", () => {
  assert.equal(clampServings(0), 1);
  assert.equal(clampServings(2.4), 2);
  assert.equal(clampServings(120), 99);
});

test("人数・熱源・調理器具を1行で表す", () => {
  assert.equal(formatSetup({ servings: 2, heat_sources: ["IH"], tools: ["鍋"] }), "2人分 ・ IH ・ 鍋");
  assert.equal(formatSetup({ servings: null, heat_sources: [], tools: [] }), "");
});

test("共有用のテキストは投稿フォームの順に並べ、改良回数とURLを添える", () => {
  const text = formatRecipeForSharing(
    {
      title: "肉じゃが",
      description: null,
      servings: 2,
      heat_sources: ["IH"],
      tools: ["鍋"],
      ingredients: [{ name: "じゃがいも", amount: 3, unit: "個" }, { name: "塩", amount: null, unit: null }],
      steps: [{ body: "切る", image_url: null }, { body: "煮る", image_url: null }],
    },
    { url: "https://example.com/r/1", changesCount: 4 }
  );
  assert.equal(
    text,
    [
      "肉じゃが",
      "",
      "【材料（2人分）】",
      "・じゃがいも　3個",
      "・塩　適量",
      "",
      "【使うもの】",
      "IH、鍋",
      "",
      "【作り方】",
      "1. 切る",
      "2. 煮る",
      "",
      "CookHubで4回の改良を重ねたレシピ: https://example.com/r/1",
    ].join("\n")
  );
});

test("行を上下に入れ替え、端では動かさない", () => {
  assert.deepEqual(moveItem(["a", "b", "c"], 1, -1), ["b", "a", "c"]);
  assert.deepEqual(moveItem(["a", "b", "c"], 1, 1), ["a", "c", "b"]);
  const items = ["a", "b"];
  assert.equal(moveItem(items, 0, -1), items);
  assert.equal(moveItem(items, 1, 1), items);
});

test("分量は1つの数量だけを読み取り、幅や言葉はそのまま", () => {
  assert.equal(parseQuantity("1と1/2"), 1.5);
  assert.equal(parseQuantity("1/2"), 0.5);
  assert.equal(parseQuantity(200), 200);
  assert.equal(parseQuantity("1〜2"), null);
  assert.equal(parseQuantity("少々"), null);
});

test("重さと体積は材料の重さが分かるときだけ互いに換算し、分からなければ推測しない", () => {
  assert.equal(convertAmount(1, "大さじ", "mL"), "15");
  assert.equal(convertAmount("1と1/2", "大さじ", "小さじ"), "4と1/2");
  assert.equal(convertAmount(300, "g", "kg"), "0.3");
  assert.equal(convertAmount(1, "カップ", "mL"), "200");
  assert.equal(convertAmount(1, "大さじ", "g", { gramsPerMl: 1.2 }), "18");
  assert.equal(convertAmount(18, "g", "大さじ", { gramsPerMl: 1.2 }), "1");
  assert.equal(convertAmount(200, "g", "カップ"), null);
  assert.equal(convertAmount(2, "個", "g", { gramsPerPiece: 50 }), "100");
  assert.equal(convertAmount("少々", "大さじ", "mL"), null);

  assert.deepEqual(convertibleUnits("個"), []);
  assert.deepEqual(convertibleUnits("個", { gramsPerPiece: 50 }).slice(0, 3), ["個", "g", "kg"]);
  assert.ok(!convertibleUnits("g").includes("大さじ"));
  assert.ok(convertibleUnits("g", { gramsPerMl: 0.6 }).includes("大さじ"));
  assert.ok(convertibleUnits("大さじ").includes("小さじ"));
});

test("小さな量は換算しても0にならず、2桁の有効数字で残る", () => {
  assert.equal(convertAmount(1, "g", "kg"), "0.001");
  assert.equal(convertAmount(4, "g", "kg"), "0.004");
  assert.equal(convertAmount(15, "g", "kg"), "0.015");
  assert.equal(convertAmount(1, "mL", "L"), "0.001");
  assert.equal(convertAmount(1, "mL", "大さじ"), "0.067");
  assert.equal(convertAmount(1, "mL", "カップ"), "0.005");
  assert.equal(convertAmount(2, "mL", "小さじ"), "0.4");
});

test("検索条件はURLのパラメータと行き来できる", () => {
  const filters = { q: "肉じゃが", heat: ["IH"], tools: ["鍋", "フライパン"], servings: 4 };
  assert.deepEqual(filtersFromParams(filtersToParams(filters)), filters);
  assert.deepEqual(filtersFromParams({}), EMPTY_FILTERS);
  assert.equal(hasSearchCriteria({ ...EMPTY_FILTERS, servings: 2 }), true);
});

test("器具は熱源と同じく、選んだ数だけ条件に数える", () => {
  assert.equal(hasSearchCriteria(EMPTY_FILTERS), false);
  assert.equal(hasSearchCriteria({ ...EMPTY_FILTERS, tools: ["鍋"] }), true);
  assert.equal(countFilters({ ...EMPTY_FILTERS, heat: ["IH"], tools: ["鍋", "フライパン"] }), 3);
});

test("マイキッチンは検索条件に展開され、並び順が違っても同じ環境とみなす", () => {
  const kitchen = { servings: 2, heat_sources: ["IH", "電子レンジ"], tools: ["鍋"] };
  const filters = filtersFromSetup(kitchen, "カレー");
  assert.deepEqual(filters, { q: "カレー", heat: ["IH", "電子レンジ"], tools: ["鍋"], servings: 2 });
  assert.ok(hasSameSetup(filters, { ...filters, q: "", heat: ["電子レンジ", "IH"] }));
  assert.ok(!hasSameSetup(filters, { ...filters, servings: null }));
});

test("分量は空の値を飛ばして並べる", () => {
  assert.equal(formatIngredientAmount({ amount: 3, unit: "個" }), "3個");
  assert.equal(formatIngredientAmount({ amount: null, unit: null }), "");
  assert.equal(formatIngredientAmount({ amount: 0, unit: "" }), "0");
  assert.equal(formatIngredientAmount({ amount: 2, unit: "大さじ" }), "大さじ2");
  assert.equal(formatIngredientAmount({ amount: null, unit: "小さじ" }), "小さじ");
});

test("http(s) 以外の URL は弾く", () => {
  assert.ok(isHttpUrl("https://example.com/a.png"));
  assert.ok(isHttpUrl("HTTP://example.com"));
  assert.ok(!isHttpUrl("javascript:alert(1)"));
});

test("経過時間を日本語で表す", () => {
  const now = Date.parse("2026-11-05T12:00:00Z");
  assert.equal(formatRelativeTime("2026-11-05T11:59:40Z", now), "たった今");
  assert.equal(formatRelativeTime("2026-11-05T11:30:00Z", now), "30分前");
  assert.equal(formatRelativeTime("2026-11-05T09:00:00Z", now), "3時間前");
  assert.equal(formatRelativeTime("2026-11-02T12:00:00Z", now), "3日前");
  assert.equal(formatRelativeTime("invalid", now), "");
});

test("家系図は深さ優先で並べ、見えない親を持つ枝は根として扱う", () => {
  const rows = flattenFamilyTree([node(1, null), node(2, 1), node(3, 2), node(4, 1), node(5, 99)]);
  assert.deepEqual(
    rows.map((row) => [row.node.id, row.depth, row.childCount]),
    [
      [1, 0, 2],
      [2, 1, 1],
      [3, 2, 0],
      [4, 1, 0],
      [5, 0, 0],
    ]
  );
});

test("家系図の図では葉を1列ずつ並べ、親を子の真ん中に置く", () => {
  const layout = layoutFamilyTree([node(1, null), node(2, 1), node(3, 2), node(4, 1), node(5, 99)]);
  assert.deepEqual(
    layout.nodes.map((item) => [item.node.id, item.depth, item.x]),
    [
      [1, 0, 0.5],
      [2, 1, 0],
      [3, 2, 0],
      [4, 1, 1],
      [5, 0, 2],
    ]
  );
  assert.deepEqual(layout.links, [
    { parentId: 1, childIds: [2, 4] },
    { parentId: 2, childIds: [3] },
  ]);
  assert.equal(layout.columns, 3);
  assert.equal(layout.depthCount, 3);
});

test("家系図は循環していても止まる", () => {
  const rows = flattenFamilyTree([node(1, null), node(2, 3), node(3, 2)]);
  assert.deepEqual(rows.map((row) => row.node.id), [1]);
});

test("塩分・糖質の量と差は小数1桁のgで、減ったら −、増えたら + を付ける", () => {
  assert.equal(formatGrams(2.6), "2.6g");
  assert.equal(formatGrams(3), "3g");
  assert.equal(formatGramsDelta(-0.8), "−0.8g");
  assert.equal(formatGramsDelta(0.44), "+0.4g");
  assert.equal(formatGramsDelta(0.01), "±0g");
});

test("フィードは何をしたかを短く言い、タイトルを繰り返すだけの自動メッセージは出さない", () => {
  assert.equal(feedAction("create"), "レシピを作りました");
  assert.equal(feedAction("arrange"), "アレンジを作りました");
  assert.equal(feedAction("unknown"), "レシピを更新しました");
  assert.equal(feedMessage("レシピを作成: 肉じゃが"), null);
  assert.equal(feedMessage("レシピを更新: 肉じゃが"), null);
  assert.equal(feedMessage("以前の作り方に戻す: 肉じゃが（abc1234）"), null);
  assert.equal(feedMessage("提案を取り込み: 塩を減らす（aさん）"), "塩を減らす（aさん）");
  assert.equal(feedMessage("砂糖を半分にした"), "砂糖を半分にした");
});
