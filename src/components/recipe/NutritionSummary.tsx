import { StyleSheet, Text, View } from "react-native";
import { textStyles, spacing } from "../../theme";
import { formatGrams, type Nutrition } from "../../lib/api-recipe";
import { NutritionCaveats } from "./NutritionCaveats";
import { Card } from "../ui/Card";

export function NutritionSummary({ nutrition }: { nutrition: Nutrition }) {
  if (nutrition.counted.length === 0) {
    return <Text style={styles.hint}>塩分・糖質を計算できる材料がありません。</Text>;
  }
  return (
    <Card>
      <View style={styles.nutritionLines}>
        <Text style={styles.scope}>{nutrition.per_serving ? "1人分あたり" : "レシピ全体"}</Text>
        <View style={styles.values}>
          <Text style={styles.value}>
            <Text style={styles.label}>塩分 </Text>
            {formatGrams(nutrition.salt)}
          </Text>
          <Text style={styles.value}>
            <Text style={styles.label}>糖質 </Text>
            {formatGrams(nutrition.sugar)}
          </Text>
        </View>
        <NutritionCaveats nutrition={nutrition} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  scope: textStyles.meta,
  values: {
    flexDirection: "row",
    gap: spacing.xl,
  },
  label: textStyles.meta,
  value: textStyles.itemTitle,
  hint: {
    ...textStyles.meta,
    lineHeight: 16,
  },
  nutritionLines: {
    gap: spacing.xs,
  },
});
