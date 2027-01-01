import test from "node:test";
import assert from "node:assert/strict";
import { loadFromApp, mount, mountedProps, React } from "./support/app-harness.mjs";
import { recipePage } from "./support/recipe-screen.mjs";

const { RecipeCard } = loadFromApp("components/recipe/RecipeList.tsx");

test("器具の検索結果には、レシピに無い器具があるときだけそれを出す", async () => {
  const recipes = [recipePage({ id: "a", missing_tools: ["ガス", "鍋"] }), recipePage({ id: "b", missing_tools: [] })];
  const list = await mount(recipes.map((recipe) => React.createElement(RecipeCard, { key: recipe.id, recipe })));
  const notes = mountedProps("Text").map(({ children }) => [children].flat().join("")).filter((text) => text.startsWith("このレシピに無い器具"));
  await list.unmount();
  assert.deepEqual(notes, ["このレシピに無い器具: ガス・鍋"]);
});
