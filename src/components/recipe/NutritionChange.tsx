import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";
import { formatGrams, formatGramsDelta, type Nutrition } from "../../lib/api-recipe";
import { NutritionCaveats } from "./NutritionCaveats";
import { Card } from "../ui/Card";

// Before / after of a proposal: "塩分 2.6g → 1.8g（−0.8g）".
export function NutritionChange({ before, after, delta }: { before: Nutrition; after: Nutrition; delta: { salt: number; sugar: number } }) {
  const nutrientRows = [
    { label: "塩分", beforeGrams: before.salt, afterGrams: after.salt, deltaGrams: delta.salt },
    { label: "糖質", beforeGrams: before.sugar, afterGrams: after.sugar, deltaGrams: delta.sugar },
  ];
  return (
    <Card>
      <View style={styles.nutritionChangeLines}>
        <Text style={styles.scope}>{after.per_serving ? "1人分あたり" : "レシピ全体"}</Text>
        {nutrientRows.map((row) => (
          <View key={row.label} style={styles.changeRow}>
            <Text style={styles.label}>{row.label}</Text>
            <Text style={styles.from}>{formatGrams(row.beforeGrams)}</Text>
            <Text style={styles.arrow}>→</Text>
            <Text style={styles.value}>{formatGrams(row.afterGrams)}</Text>
            <Text style={[styles.delta, row.deltaGrams < 0 && styles.down, row.deltaGrams > 0 && styles.up]}>
              （{formatGramsDelta(row.deltaGrams)}）
            </Text>
          </View>
        ))}
        {before.per_serving !== after.per_serving ? <Text style={styles.hint}>人数の記載が変わるため、単純には比べられません。</Text> : null}
        <NutritionCaveats nutrition={after} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  scope: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  changeRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 4,
  },
  label: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  from: {
    fontSize: 12,
    color: colors.outline,
  },
  arrow: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  value: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onSurface,
  },
  delta: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.onSurfaceVariant,
  },
  down: {
    color: colors.mutedForest,
  },
  up: {
    color: colors.error,
  },
  hint: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.onSurfaceVariant,
  },
  nutritionChangeLines: {
    gap: 4,
  },
});
