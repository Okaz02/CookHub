import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";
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
  scope: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  values: {
    flexDirection: "row",
    gap: 20,
  },
  label: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  value: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onSurface,
  },
  hint: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.onSurfaceVariant,
  },
  nutritionLines: {
    gap: 4,
  },
});
