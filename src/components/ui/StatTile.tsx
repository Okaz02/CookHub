import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, pressedStyles, textStyles, radii, spacing } from "../../theme";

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
    <Pressable
      style={({ pressed }) => [styles.tile, styles.tab, pressed && pressedStyles.dim]}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: isSelected }}
    >
      {countAndLabel}
      <View style={[styles.indicator, isSelected && styles.selectedIndicator]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xxs,
  },
  tab: {
    paddingTop: spacing.xs,
  },
  count: textStyles.itemTitle,
  label: textStyles.meta,
  selectedText: {
    color: colors.roastedBean,
    fontWeight: "700",
  },
  indicator: {
    width: 24,
    height: 3,
    marginTop: spacing.xs,
    borderRadius: radii.pill,
  },
  selectedIndicator: {
    backgroundColor: colors.roastedBean,
  },
});
