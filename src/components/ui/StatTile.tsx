import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";

type Props = {
  label: string;
  // Not loaded yet when undefined; shown as "-".
  count: number | undefined;
  // Makes the tile a tab: the selected one is coloured and underlined.
  onPress?: () => void;
  isSelected?: boolean;
};

// A large number over a short label, laid out in a row of equal tiles.
export function StatTile({ label, count, onPress, isSelected = false }: Props) {
  const countAndLabel = (
    <>
      <Text style={[styles.count, isSelected && styles.selectedText]}>{count ?? "-"}</Text>
      <Text style={[styles.label, isSelected && styles.selectedText]} numberOfLines={1}>
        {label}
      </Text>
    </>
  );
  if (!onPress) return <View style={styles.tile}>{countAndLabel}</View>;
  return (
    <Pressable style={[styles.tile, styles.tab]} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: isSelected }}>
      {countAndLabel}
      <View style={[styles.indicator, isSelected && styles.selectedIndicator]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  tab: {
    paddingTop: 4,
  },
  count: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.onSurface,
  },
  label: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  selectedText: {
    color: colors.roastedBean,
    fontWeight: "700",
  },
  indicator: {
    width: 24,
    height: 3,
    marginTop: 4,
    borderRadius: 999,
  },
  selectedIndicator: {
    backgroundColor: colors.roastedBean,
  },
});
