import { Text } from "@/components/ui/Text";
import type { Nutrition } from "@/lib/api-schema";

// What the totals leave out, so a low number is never read as complete, and where the numbers come from.
export function NutritionCaveats({ nutrition }: { nutrition: Nutrition }) {
  const uncountedIngredients = [...nutrition.unknown, ...nutrition.unmeasured];
  return (
    <>
      {uncountedIngredients.length > 0 ? <Text preset="meta">計算に入っていない材料: {uncountedIngredients.join("、")}</Text> : null}
      {nutrition.guessed.map((guessedIngredient) => (
        <Text key={guessedIngredient.name} preset="meta">
          「{guessedIngredient.name}」は「{guessedIngredient.food}」として計算しています。
        </Text>
      ))}
      <Text preset="meta">日本食品標準成分表2023から計算した目安です。</Text>
    </>
  );
}
