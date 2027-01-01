import test from "node:test";
import assert from "node:assert/strict";
import { loadFromApp, mount, mountedProps, React } from "./support/app-harness.mjs";

const { RecipeChangesView } = loadFromApp("components/recipe/RecipeChangesView.tsx");

test("「量は同じ」と出すのは、重さの差が、書き方を変えた端数だけのとき", async () => {
  const noteFor = async (fromGrams, toGrams) => {
    const amountOf = (grams) => ({ amount: grams, unit: "g", grams });
    const amountField = { name: "amount", from: amountOf(fromGrams), to: amountOf(toGrams), grams_delta: toGrams - fromGrams };
    const changes = [{ section: "ingredients", rows: [{ diff_type: "modified", subject: { kind: "ingredient", name: "塩" }, fields: [amountField] }] }];
    const page = await mount(React.createElement(RecipeChangesView, { changes }));
    const note = mountedProps("Text").at(-1).children;
    await page.unmount();
    return note;
  };
  assert.deepEqual([await noteFor(15, 15.3), await noteFor(0.3, 0.6), await noteFor(150, 120)], ["量は同じ", "+0.3g", "−30g"]);
});
