import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";
import { formatGrams, formatGramsDelta, type Nutrition } from "../lib/api-recipe";

const SOURCE = "日本食品標準成分表（八訂）増補2023 の食塩相当量と利用可能炭水化物から計算した目安です。";

function scopeLabel(nutrition: Nutrition) {
  return nutrition.per_serving ? "1人分あたり" : "レシピ全体（人数の記載なし）";
}

// What the totals leave out, so a low number is never read as complete.
function Caveats({ nutrition }: { nutrition: Nutrition }) {
  const missing = [...nutrition.unknown, ...nutrition.unmeasured];
  return (
    <>
      {missing.length > 0 ? <Text style={styles.hint}>計算に入っていない材料: {missing.join("、")}</Text> : null}
      {nutrition.guessed.map((item) => (
        <Text key={item.name} style={styles.hint}>
          「{item.name}」は「{item.food}」として計算しています。
        </Text>
      ))}
    </>
  );
}

export function NutritionSummary({ nutrition }: { nutrition: Nutrition }) {
  if (nutrition.counted.length === 0) {
    return <Text style={styles.hint}>塩分・糖質を計算できる材料がありません。</Text>;
  }
  return (
    <View style={styles.box}>
      <Text style={styles.scope}>{scopeLabel(nutrition)}</Text>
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
      <Caveats nutrition={nutrition} />
      <Text style={styles.hint}>{SOURCE}</Text>
    </View>
  );
}

type ChangeProps = { before: Nutrition; after: Nutrition; delta: { salt: number; sugar: number } };

// Before / after of a proposal: "塩分 2.6g → 1.8g（−0.8g）".
export function NutritionChange({ before, after, delta }: ChangeProps) {
  const rows = [
    { label: "塩分", from: before.salt, to: after.salt, change: delta.salt },
    { label: "糖質", from: before.sugar, to: after.sugar, change: delta.sugar },
  ];
  return (
    <View style={styles.box}>
      <Text style={styles.scope}>{scopeLabel(after)}</Text>
      {rows.map((row) => (
        <View key={row.label} style={styles.changeRow}>
          <Text style={styles.label}>{row.label}</Text>
          <Text style={styles.from}>{formatGrams(row.from)}</Text>
          <Text style={styles.arrow}>→</Text>
          <Text style={styles.value}>{formatGrams(row.to)}</Text>
          <Text style={[styles.delta, row.change < 0 && styles.down, row.change > 0 && styles.up]}>
            （{formatGramsDelta(row.change)}）
          </Text>
        </View>
      ))}
      {before.per_serving !== after.per_serving ? <Text style={styles.hint}>人数の記載が変わるため、単純には比べられません。</Text> : null}
      <Caveats nutrition={after} />
      <Text style={styles.hint}>{SOURCE}</Text>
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
  values: {
    flexDirection: "row",
    gap: 20,
  },
  label: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  value: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.onSurface,
  },
  changeRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 6,
  },
  from: {
    fontSize: 14,
    color: colors.outline,
  },
  arrow: {
    fontSize: 14,
    color: colors.onSurfaceVariant,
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
