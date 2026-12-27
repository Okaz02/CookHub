import test from "node:test";
import assert from "node:assert/strict";
import { amountTextWithUnit } from "../src/lib/units.ts";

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
