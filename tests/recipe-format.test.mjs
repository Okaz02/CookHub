import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCompareSections,
  environmentKey,
  flattenFamilyTree,
  formatIngredientAmount,
  formatRelativeTime,
  getRecipeStateBadges,
  isChangedRow,
  isDraftStatus,
  isHttpUrl,
  isPrivateStatus,
  toRecipeStatus,
} from "../src/lib/recipe-format.ts";

function content(overrides = {}) {
  return {
    title: "肉じゃが",
    description: null,
    thumbnail: null,
    recipe_status: "public",
    environment: [],
    ingredients: [],
    steps: [],
    ...overrides,
  };
}

function node(id, treeParentId) {
  return { id, tree_parent_id: treeParentId };
}

test("公開状態は下書き・公開範囲と相互に変換できる", () => {
  for (const isDraft of [true, false]) {
    for (const isPrivate of [true, false]) {
      const status = toRecipeStatus(isDraft, isPrivate);
      assert.equal(isDraftStatus(status), isDraft);
      assert.equal(isPrivateStatus(status), isPrivate);
    }
  }
  assert.deepEqual(
    getRecipeStateBadges({ recipe_status: "private_draft" }).map((badge) => badge.label),
    ["下書き", "自分のみ"]
  );
});

test("分量は空の値を飛ばして並べる", () => {
  assert.equal(formatIngredientAmount({ amount: 3, unit: "個" }), "3 個");
  assert.equal(formatIngredientAmount({ amount: null, unit: null }), "");
  assert.equal(formatIngredientAmount({ amount: 0, unit: "" }), "0");
});

test("必須環境の比較キーは並び順に左右されない", () => {
  const a = [{ key_name: "人数", value: "2人分" }, { key_name: "熱源", value: "IH" }];
  assert.equal(environmentKey(a), environmentKey([...a].reverse()));
  assert.notEqual(environmentKey(a), environmentKey([{ key_name: "人数", value: "4人分" }]));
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

test("同じ名前の材料を1行にまとめずに比較する", () => {
  const before = content({
    ingredients: [
      { name: "塩", amount: 1, unit: "g" },
      { name: "塩", amount: 2, unit: "g" },
    ],
  });
  const after = content({
    ingredients: [
      { name: "塩", amount: 1, unit: "g" },
      { name: "塩", amount: 3, unit: "g" },
      { name: "砂糖", amount: null, unit: null },
    ],
  });
  const rows = buildCompareSections(before, after).find((section) => section.title === "材料").rows;
  assert.deepEqual(
    rows.map((row) => [row.label, row.before, row.after]),
    [
      ["塩", "1 g", "1 g"],
      ["塩（2）", "2 g", "3 g"],
      ["砂糖", null, "適量"],
    ]
  );
  assert.deepEqual(rows.map(isChangedRow), [false, true, true]);
});

test("手順は位置で比較し、削除された手順も出す", () => {
  const before = content({ steps: [{ body: "切る" }, { body: "煮る" }] });
  const after = content({ steps: [{ body: "切る" }] });
  const rows = buildCompareSections(before, after).find((section) => section.title === "手順").rows;
  assert.deepEqual(rows.filter(isChangedRow).map((row) => [row.label, row.before, row.after]), [["手順 2", "煮る", null]]);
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

test("家系図は循環していても止まる", () => {
  const rows = flattenFamilyTree([node(1, null), node(2, 3), node(3, 2)]);
  assert.deepEqual(rows.map((row) => row.node.id), [1]);
});
