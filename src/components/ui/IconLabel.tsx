import { Pressable, StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, controlHeight, hitSlopFor, iconSize, pressedStyles, spacing } from "../../theme";
import { Text } from "./Text";
import type { IconName } from "./icons";

type IconLabelVariant = "accent" | "quiet" | "inverse" | "favorite";

type Props = {
  icon: IconName;
  label: string;
  variant?: IconLabelVariant;
  layout?: "inline" | "stacked";
  numberOfLines?: number;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

const ICON_COLOR_BY_VARIANT: Record<IconLabelVariant, string> = {
  accent: colors.mutedForest,
  quiet: colors.outline,
  inverse: colors.linenCream,
  favorite: colors.error,
};

export function IconLabel({
  icon,
  label,
  variant = "accent",
  layout = "inline",
  numberOfLines,
  onPress,
  disabled = false,
  accessibilityLabel,
}: Props) {
  const iconAndLabel = (
    <>
      <MaterialIcons name={icon} size={iconSize.sm} color={ICON_COLOR_BY_VARIANT[variant]} />
      <Text preset="meta" style={[styles.label, variant === "inverse" && styles.inverseLabel]} numberOfLines={numberOfLines}>
        {label}
      </Text>
    </>
  );
  const layoutStyle = layout === "stacked" ? styles.stacked : styles.inline;
  if (onPress) {
    return (
      <Pressable
        style={({ hovered, pressed }) => [layoutStyle, styles.pressable, (hovered || pressed) && pressedStyles.dim]}
        onPress={onPress}
        disabled={disabled}
        hitSlop={hitSlopFor(controlHeight.md)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled }}
      >
        {iconAndLabel}
      </Pressable>
    );
  }
  return (
    <View style={layoutStyle} accessibilityLabel={accessibilityLabel}>
      {iconAndLabel}
    </View>
  );
}

const styles = StyleSheet.create({
  inline: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  stacked: {
    alignItems: "center",
    gap: spacing.xxs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  pressable: {
    minHeight: controlHeight.md,
    justifyContent: "center",
  },
  label: {
    flexShrink: 1,
  },
  inverseLabel: {
    color: colors.linenCream,
  },
});
