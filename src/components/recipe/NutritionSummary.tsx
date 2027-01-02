import { StyleSheet, View } from "react-native";
import { spacing } from "@/theme";
import { Text } from "@/components/ui/Text";
import { formatGrams } from "@/lib/api-recipe";
import type { Nutrition } from "@/lib/api-schema";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { NutritionCaveats } from "./NutritionCaveats";

export function NutritionSummary({ title, nutrition }: { title: string; nutrition: Nutrition }) {
  return (
    <Section title={title} info={<NutritionCaveats nutrition={nutrition} />}>
      {nutrition.counted.length === 0 ? <Text preset="meta">塩分・糖質を計算できる材料がありません。</Text> : <NutritionTotals nutrition={nutrition} />}
    </Section>
  );
}

function NutritionTotals({ nutrition }: { nutrition: Nutrition }) {
  // Ingredients that could not be counted can only add to the totals.
  const isPartial = nutrition.unknown.length + nutrition.unmeasured.length > 0;
  const totalText = (grams: number) => `${formatGrams(grams)}${isPartial ? "以上" : ""}`;
  return (
    <Card style={styles.totals}>
      <Text preset="meta">{nutrition.per_serving ? "1人分あたり" : "レシピ全体"}</Text>
      <View style={styles.values}>
        <Text preset="itemTitle">
          <Text preset="meta">塩分 </Text>
          {totalText(nutrition.salt)}
        </Text>
        <Text preset="itemTitle">
          <Text preset="meta">糖質 </Text>
          {totalText(nutrition.sugar)}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  values: {
    flexDirection: "row",
    gap: spacing.xl,
  },
  totals: {
    gap: spacing.xs,
  },
});
