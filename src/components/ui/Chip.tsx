import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { IconName } from "./icons";
import { colors, controlHeight, hitSlopFor, iconSize, pressedStyles, textStyles, radii, spacing } from "../../theme";

type Props = {
  label: string;
  onPress?: () => void;
  isSelected?: boolean;
  leading?: ReactNode;
  icon?: IconName;
  trailingIcon?: IconName;
  style?: StyleProp<ViewStyle>;
};

export function Chip({ label, onPress, isSelected = false, leading, icon, trailingIcon, style }: Props) {
  const iconColor = isSelected ? colors.linenCream : colors.onSurfaceVariant;
  const chipStyle = [styles.chip, leading ? styles.withLeading : null, isSelected && styles.selected];
  const content = (
    <>
      {leading}
      {icon ? <MaterialIcons name={icon} size={iconSize.sm} color={iconColor} /> : null}
      <Text style={[styles.label, isSelected && styles.selectedLabel]} numberOfLines={1}>
        {label}
      </Text>
      {trailingIcon ? <MaterialIcons name={trailingIcon} size={iconSize.sm} color={iconColor} /> : null}
    </>
  );
  // A chip without onPress is a label, so a card around it stays the only button.
  if (!onPress) return <View style={[chipStyle, style]}>{content}</View>;
  return (
    <Pressable
      style={({ pressed }) => [chipStyle, pressed && pressedStyles.dim, style]}
      onPress={onPress}
      hitSlop={hitSlopFor(controlHeight.sm)}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    maxWidth: "100%",
    height: controlHeight.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xxs,
    paddingHorizontal: spacing.sm,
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
