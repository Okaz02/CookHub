import { StyleSheet, Text } from "react-native";
import { colors } from "../../theme";
import type { Nutrition } from "../../lib/api-recipe";

// What the totals leave out, so a low number is never read as complete, and where the numbers come from.
export function NutritionCaveats({ nutrition }: { nutrition: Nutrition }) {
  const uncountedIngredients = [...nutrition.unknown, ...nutrition.unmeasured];
  return (
    <>
      {uncountedIngredients.length > 0 ? <Text style={styles.hint}>計算に入っていない材料: {uncountedIngredients.join("、")}</Text> : null}
      {nutrition.guessed.map((guessedIngredient) => (
        <Text key={guessedIngredient.name} style={styles.hint}>
          「{guessedIngredient.name}」は「{guessedIngredient.food}」として計算しています。
        </Text>
      ))}
      <Text style={styles.hint}>日本食品標準成分表2023から計算した目安です。</Text>
    </>
  );
}

const styles = StyleSheet.create({
  hint: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.onSurfaceVariant,
  },
});
