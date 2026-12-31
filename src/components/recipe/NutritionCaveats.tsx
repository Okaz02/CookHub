import { } from "react-native";
import {  } from "../../theme";
import { Text } from "../ui/Text";
import type { Nutrition } from "../../lib/api-recipe";

// What the totals leave out, so a low number is never read as complete, and where the numbers come from.
export function NutritionCaveats({ nutrition }: { nutrition: Nutrition }) {
  const uncountedIngredients = [...nutrition.unknown, ...nutrition.unmeasured];
  return (
    <>
      {uncountedIngredients.length > 0 ? <Text preset="hint">計算に入っていない材料: {uncountedIngredients.join("、")}</Text> : null}
      {nutrition.guessed.map((guessedIngredient) => (
        <Text key={guessedIngredient.name} preset="hint">
          「{guessedIngredient.name}」は「{guessedIngredient.food}」として計算しています。
        </Text>
      ))}
      <Text preset="hint">日本食品標準成分表2023から計算した目安です。</Text>
    </>
  );
}
