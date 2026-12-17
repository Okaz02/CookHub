import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, controlHeight, hitSlopFor, iconSize, pressedStyles, textStyles, spacing } from "../../theme";
import type { IconName } from "./icons";

export type IconLabelVariant = "accent" | "quiet" | "inverse" | "favorite";

type Props = {
  icon: IconName;
  label: string;
  variant?: IconLabelVariant;
  layout?: "inline" | "stacked";
  numberOfLines?: number;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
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
  style,
}: Props) {
  const iconAndLabel = (
    <>
      <MaterialIcons name={icon} size={iconSize.sm} color={ICON_COLOR_BY_VARIANT[variant]} />
      <Text style={[styles.label, variant === "inverse" && styles.inverseLabel]} numberOfLines={numberOfLines}>
        {label}
      </Text>
    </>
  );
  const layoutStyle = layout === "stacked" ? styles.stacked : styles.inline;
  if (onPress) {
    return (
      <Pressable
        style={({ pressed }) => [layoutStyle, styles.pressable, pressed && pressedStyles.dim, style]}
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
    <View style={[layoutStyle, style]} accessibilityLabel={accessibilityLabel}>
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
    ...textStyles.meta,
    flexShrink: 1,
  },
  inverseLabel: {
    color: colors.linenCream,
  },
});
