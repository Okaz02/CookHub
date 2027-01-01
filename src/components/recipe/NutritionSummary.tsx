import { StyleSheet, View } from "react-native";
import { spacing } from "@/theme";
import { Text } from "@/components/ui/Text";
import { formatGrams } from "@/lib/api-recipe";
import type { Nutrition } from "@/lib/api-schema";
import { NutritionCaveats } from "./NutritionCaveats";
import { Card } from "@/components/ui/Card";

export function NutritionSummary({ nutrition }: { nutrition: Nutrition }) {
  if (nutrition.counted.length === 0) {
    return <Text preset="meta">塩分・糖質を計算できる材料がありません。</Text>;
  }
  return (
    <Card style={styles.nutritionLines}>
      <Text preset="meta">{nutrition.per_serving ? "1人分あたり" : "レシピ全体"}</Text>
      <View style={styles.values}>
        <Text preset="itemTitle">
          <Text preset="meta">塩分 </Text>
          {formatGrams(nutrition.salt)}
        </Text>
        <Text preset="itemTitle">
          <Text preset="meta">糖質 </Text>
          {formatGrams(nutrition.sugar)}
        </Text>
      </View>
      <NutritionCaveats nutrition={nutrition} />
    </Card>
  );
}

const styles = StyleSheet.create({
  values: {
    flexDirection: "row",
    gap: spacing.xl,
  },
  nutritionLines: {
    gap: spacing.xs,
  },
});
