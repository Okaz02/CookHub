import test from "node:test";
import assert from "node:assert/strict";
import { loadFromApp } from "./support/app-harness.mjs";

const { convertAmount, formatIngredientAmount } = loadFromApp("lib/units.ts");

const ingredient = (overrides) => ({ name: "材料", amount: null, unit: null, grams_per_ml: null, grams_per_piece: null, ...overrides });

test("kg・L への換算は、2桁より細かい量も残す", () => {
  assert.equal(convertAmount(ingredient({ amount: 1250, unit: "g" }), "kg"), "1.25kg");
  assert.equal(convertAmount(ingredient({ amount: 12500, unit: "g" }), "kg"), "12.5kg");
  assert.equal(convertAmount(ingredient({ amount: 1250, unit: "mL" }), "L"), "1.25L");
  assert.equal(convertAmount(ingredient({ amount: 1000, unit: "g" }), "kg"), "1kg");
  assert.equal(convertAmount(ingredient({ amount: 4, unit: "g" }), "kg"), "0.004kg");
});

test("そのほかの換算は、読みやすい形に丸める", () => {
  assert.equal(convertAmount(ingredient({ amount: 1.5, unit: "kg" }), "g"), "1500g");
  assert.equal(convertAmount(ingredient({ amount: 1, unit: "大さじ", grams_per_ml: 0.916 }), "g"), "14g");
  assert.equal(convertAmount(ingredient({ amount: 1, unit: "小さじ", grams_per_ml: 0.916 }), "g"), "4.6g");
  assert.equal(convertAmount(ingredient({ amount: 100, unit: "mL" }), "カップ"), "カップ1/2");
  assert.equal(convertAmount(ingredient({ amount: 2, unit: "個", grams_per_piece: 50 }), "g"), "100g");
});

test("重さが分からない材料は換算しない", () => {
  assert.equal(convertAmount(ingredient({ amount: 1, unit: "大さじ" }), "g"), null);
  assert.equal(convertAmount(ingredient({ amount: 1, unit: "個" }), "g"), null);
});

test("分量は編集欄と同じ書き方で出す", () => {
  assert.equal(formatIngredientAmount({ amount: 200, unit: "g" }), "200g");
  assert.equal(formatIngredientAmount({ amount: 0.5, unit: "大さじ" }), "大さじ1/2");
  assert.equal(formatIngredientAmount({ amount: null, unit: "少々" }), "少々");
  assert.equal(formatIngredientAmount({ amount: null, unit: null }), "");
});

test("8分の1や6分の1は、小数第2位で保存されていても分数で出し、重さは小数のまま出す", () => {
  const written = [[0.13, "個"], [1.17, "大さじ"], [0.38, "本"], [0.13, "kg"]].map(([amount, unit]) => formatIngredientAmount({ amount, unit }));
  assert.deepEqual(written, ["1/8個", "大さじ1と1/6", "3/8本", "0.13kg"]);
});
