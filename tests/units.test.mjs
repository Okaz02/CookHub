import test from "node:test";
import assert from "node:assert/strict";
import { amountTextWithUnit, convertAmount } from "../src/lib/units.ts";

test("範囲の分量に単位を付けても、入力した数字が残る", () => {
  assert.equal(amountTextWithUnit("1〜2", "個"), "1〜2個");
  assert.equal(amountTextWithUnit("1-2", "g"), "1-2g");
  assert.equal(amountTextWithUnit("1〜2", "大さじ"), "大さじ1〜2");
});

test("範囲の分量の単位を選び直すと、単位だけが入れ替わる", () => {
  assert.equal(amountTextWithUnit("1〜2個", "本"), "1〜2本");
  assert.equal(amountTextWithUnit("大さじ1〜2", "小さじ"), "小さじ1〜2");
});

test("1つの数・書きかけの単位・言葉の単位は、これまでどおり扱う", () => {
  assert.equal(amountTextWithUnit("200", "g"), "200g");
  assert.equal(amountTextWithUnit("200g", "大さじ"), "大さじ200");
  assert.equal(amountTextWithUnit("200g", ""), "200");
  assert.equal(amountTextWithUnit("大", "大さじ"), "大さじ");
  assert.equal(amountTextWithUnit("1〜2個", "適量"), "適量");
});

const ingredient = (overrides) => ({ name: "材料", amount: null, unit: null, grams_per_ml: null, grams_per_piece: null, ...overrides });

test("kg・L への換算は、2桁より細かい量も残す", () => {
  assert.equal(convertAmount(ingredient({ amount: 1250, unit: "g" }), "kg"), "1.25");
  assert.equal(convertAmount(ingredient({ amount: 12500, unit: "g" }), "kg"), "12.5");
  assert.equal(convertAmount(ingredient({ amount: 1250, unit: "mL" }), "L"), "1.25");
  assert.equal(convertAmount(ingredient({ amount: 1000, unit: "g" }), "kg"), "1");
  assert.equal(convertAmount(ingredient({ amount: 4, unit: "g" }), "kg"), "0.004");
});

test("そのほかの換算は、読みやすい形に丸める", () => {
  assert.equal(convertAmount(ingredient({ amount: 1.5, unit: "kg" }), "g"), "1500");
  assert.equal(convertAmount(ingredient({ amount: 1, unit: "大さじ", grams_per_ml: 0.916 }), "g"), "14");
  assert.equal(convertAmount(ingredient({ amount: 1, unit: "小さじ", grams_per_ml: 0.916 }), "g"), "4.6");
  assert.equal(convertAmount(ingredient({ amount: 100, unit: "mL" }), "カップ"), "1/2");
  assert.equal(convertAmount(ingredient({ amount: 2, unit: "個", grams_per_piece: 50 }), "g"), "100");
});

test("重さが分からない材料は換算しない", () => {
  assert.equal(convertAmount(ingredient({ amount: 1, unit: "大さじ" }), "g"), null);
  assert.equal(convertAmount(ingredient({ amount: 1, unit: "個" }), "g"), null);
});
