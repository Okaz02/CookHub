import test from "node:test";
import assert from "node:assert/strict";
import { act, buttonLabelled, mountedProps, shownTexts } from "./support/app-harness.mjs";
import { openRecipeScreen, recipePage } from "./support/recipe-screen.mjs";

const ingredient = (fields) => ({ id: fields.name, amount: null, unit: null, grams: null, grams_per_ml: null, grams_per_piece: null, food: null, ...fields });
const OIL = ingredient({ name: "サラダ油", amount: 1, unit: "大さじ", grams: 13.7, grams_per_ml: 0.916, food: { code: "14006", name: "調合油", exact: true } });
const chipLabel = ({ children }) => [children].flat().flatMap((child) => child?.props?.children ?? []).find((child) => child?.props?.numberOfLines === 1)?.props.children;
const chooseUnit = (unit) => act(() => mountedProps("Pressable").find((pressable) => chipLabel(pressable) === unit).onPress());

async function readConversionNote() {
  await act(() => buttonLabelled("単位の換算について").onPress());
  const note = shownTexts().find((text) => text.includes("換算"));
  await act(() => buttonLabelled("閉じる").onPress());
  return note;
}

async function openWithIngredients(ingredients) {
  const { app } = await openRecipeScreen(() => ({ json: { data: recipePage({ ingredients }) } }));
  return app;
}

test("単位を選ぶと、その単位で量った分量を出す", async () => {
  const app = await openWithIngredients([OIL]);
  await act(() => buttonLabelled("大さじ1").onPress());
  const isBasisShown = (await readConversionNote()) === "食品成分表の「調合油」として 大さじ1 = 13.7g で換算します。";
  await chooseUnit("g");
  const amountInGrams = buttonLabelled("14g") !== undefined;
  await app.unmount();
  assert.deepEqual([isBasisShown, amountInGrams], [true, true]);
});

test("重さか体積の一方しか分からない材料は、できない換算だけを断る", async () => {
  const app = await openWithIngredients([ingredient({ name: "豚肉", amount: 300, unit: "g", grams: 300 }), ingredient({ name: "特製だれ", amount: 2, unit: "カップ" })]);
  await act(() => buttonLabelled("300g").onPress());
  const noteForGrams = await readConversionNote();
  await act(() => buttonLabelled("カップ2").onPress());
  const noteForCups = await readConversionNote();
  await app.unmount();
  assert.deepEqual([noteForGrams, noteForCups], ["大さじ1の重さが分からない材料なので、大さじやカップには換算しません。", "重さの分からない材料なので、gとの換算はしません。"]);
});

test("登録済みの印は、名前がそのまま登録されている材料だけに付ける", async () => {
  const app = await openWithIngredients([OIL, { ...OIL, id: "partly", name: "わが家のサラダ油", food: { ...OIL.food, exact: false } }]);
  const registeredCount = mountedProps("Icon").filter(({ accessibilityLabel }) => accessibilityLabel === "登録済み").length;
  await app.unmount();
  assert.equal(registeredCount, 1);
});
