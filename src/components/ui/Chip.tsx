import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { IconName } from "./icons";
import { colors, textStyles, radii, spacing } from "../../theme";

type Props = {
  label: string;
  onPress?: () => void;
  isSelected?: boolean;
  leading?: ReactNode;
  icon?: IconName;
  iconAtEnd?: boolean;
};

export function Chip({ label, onPress, isSelected = false, leading, icon, iconAtEnd = false }: Props) {
  const iconNode = icon ? (
    <MaterialIcons name={icon} size={18} color={isSelected ? colors.linenCream : colors.onSurfaceVariant} />
  ) : null;
  const chipStyle = [styles.chip, leading ? styles.withLeading : null, isSelected && styles.selected];
  const content = (
    <>
      {leading}
      {iconAtEnd ? null : iconNode}
      <Text style={[styles.label, isSelected && styles.selectedLabel]} numberOfLines={1}>
        {label}
      </Text>
      {iconAtEnd ? iconNode : null}
    </>
  );
  // A chip without onPress is a label, so a card around it stays the only button.
  if (!onPress) return <View style={chipStyle}>{content}</View>;
  return (
    <Pressable style={chipStyle} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: isSelected }}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xxs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  withLeading: {
    gap: spacing.xs,
    paddingLeft: spacing.xs,
  },
  selected: {
    borderColor: colors.roastedBean,
    backgroundColor: colors.roastedBean,
  },
  label: {
    ...textStyles.meta,
    flexShrink: 1,
    color: colors.onSurface,
  },
  selectedLabel: {
    color: colors.linenCream,
  },
});
