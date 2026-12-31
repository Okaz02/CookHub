import { Pressable, StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, iconSize, pressedStyles, radii, spacing } from "../../theme";
import { Text } from "./Text";
import type { IconName } from "./icons";

type Props = {
  label: string;
  icon?: IconName;
  // Not loaded yet when undefined; shown as "-".
  count: number | undefined;
  onPress?: () => void;
  isSelected?: boolean;
};

export function StatTile({ label, icon, count, onPress, isSelected = false }: Props) {
  const countAndLabel = (
    <>
      <Text preset="itemTitle" style={isSelected && styles.selectedText}>{count ?? "-"}</Text>
      {icon ? (
        <MaterialIcons name={icon} size={iconSize.sm} color={colors.outline} accessibilityLabel={label} />
      ) : (
        <Text preset="meta" style={isSelected && styles.selectedText} numberOfLines={1}>
          {label}
        </Text>
      )}
    </>
  );
  if (!onPress) return <View style={styles.tile}>{countAndLabel}</View>;
  return (
    <Pressable
      style={({ hovered, pressed }) => [styles.tile, styles.tab, (hovered || pressed) && pressedStyles.dim]}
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
  selectedText: {
    color: colors.roastedBean,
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
