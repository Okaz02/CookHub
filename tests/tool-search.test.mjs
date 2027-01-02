import test from "node:test";
import assert from "node:assert/strict";
import { loadFromApp, mount, mountedProps, React } from "./support/app-harness.mjs";
import { recipePage } from "./support/recipe-screen.mjs";

const { RecipeCard } = loadFromApp("components/recipe/RecipeList.tsx");

test("器具の検索結果には、合う器具があるときだけそれを出す", async () => {
  const recipes = [recipePage({ id: "a", matched_tools: ["ガスコンロ", "鍋"] }), recipePage({ id: "b", matched_tools: [] })];
  const list = await mount(recipes.map((recipe) => React.createElement(RecipeCard, { key: recipe.id, recipe })));
  const toolLabels = mountedProps("View").map(({ accessibilityLabel }) => accessibilityLabel).filter((label) => label?.startsWith("合う器具"));
  await list.unmount();
  assert.deepEqual(toolLabels, ["合う器具 ガスコンロ・鍋"]);
});
