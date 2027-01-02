import test from "node:test";
import assert from "node:assert/strict";
import { loadFromApp, mount, mountedProps, pageText, React } from "./support/app-harness.mjs";

const { RecipeChangesView } = loadFromApp("components/recipe/RecipeChangesView.tsx");

const amount = (value, unit, grams = null) => ({ amount: value, unit, grams });
const ingredientRow = (diffType, name, ...fields) => ({ diff_type: diffType, subject: { kind: "ingredient", name }, fields });

async function shownFor(section, ...rows) {
  const page = await mount(React.createElement(RecipeChangesView, { changes: [{ section, rows }] }));
  const shown = { text: pageText(), marks: mountedProps("Icon").map(({ accessibilityLabel }) => accessibilityLabel) };
  await page.unmount();
  return shown;
}

test("材料の変更は、名前と分量を1行で出す", async () => {
  const shown = await shownFor(
    "ingredients",
    ingredientRow("added", "水", { name: "name", from: null, to: "水" }, { name: "amount", from: null, to: amount(120, "mL", 120) }),
    ingredientRow("modified", "しょうゆ", { name: "amount", from: amount(2, "大さじ", 36), to: amount(1, "大さじ", 18), grams_delta: -18 }),
    ingredientRow("modified", "みりん", { name: "sort_order", from: 2, to: 0 }, { name: "name", from: "砂糖", to: "みりん" }),
    ingredientRow("removed", "酢", { name: "name", from: "酢", to: null })
  );
  assert.equal(shown.text, "材料水 120mL（120g）しょうゆ 大さじ2 → 大さじ1 −18g砂糖 → みりん 3番目 → 1番目酢");
  assert.deepEqual(shown.marks, ["追加", "変更", "変更", "削除"]);
});

test("「量は同じ」と出すのは、重さの差が、書き方を変えた端数だけのとき", async () => {
  const noteFor = async (fromGrams, toGrams) => {
    const amountField = { name: "amount", from: amount(fromGrams, "g", fromGrams), to: amount(toGrams, "g", toGrams), grams_delta: toGrams - fromGrams };
    const { text } = await shownFor("ingredients", ingredientRow("modified", "塩", amountField));
    return text.split(" ").at(-1);
  };
  assert.deepEqual([await noteFor(15, 15.3), await noteFor(0.3, 0.6), await noteFor(150, 120)], ["量は同じ", "+0.3g", "−30g"]);
});

test("器具は、足したものと外したものをまとめて出す", async () => {
  const toolRow = (diffType, name) => ({ diff_type: diffType, subject: null, fields: [{ name: "name", from: diffType === "removed" ? name : null, to: diffType === "added" ? name : null }] });
  const shown = await shownFor("tools", toolRow("added", "鍋"), toolRow("removed", "電子レンジ"), toolRow("added", "フライパン"));
  assert.deepEqual(shown, { text: "器具鍋・フライパン電子レンジ", marks: ["追加", "削除"] });
});
