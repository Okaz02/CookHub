import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";
import { formatGrams, formatGramsDelta, type Nutrition } from "../../lib/api-recipe";
import { NutritionCaveats } from "./NutritionCaveats";

// Before / after of a proposal: "塩分 2.6g → 1.8g（−0.8g）".
export function NutritionChange({ before, after, delta }: { before: Nutrition; after: Nutrition; delta: { salt: number; sugar: number } }) {
  const nutrientRows = [
    { label: "塩分", beforeGrams: before.salt, afterGrams: after.salt, deltaGrams: delta.salt },
    { label: "糖質", beforeGrams: before.sugar, afterGrams: after.sugar, deltaGrams: delta.sugar },
  ];
  return (
    <View style={styles.box}>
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
  );
}

const styles = StyleSheet.create({
  box: {
    gap: 6,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  scope: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  changeRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 6,
  },
  label: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  from: {
    fontSize: 14,
    color: colors.outline,
  },
  arrow: {
    fontSize: 14,
    color: colors.onSurfaceVariant,
  },
  value: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.onSurface,
  },
  delta: {
    fontSize: 14,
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
});
