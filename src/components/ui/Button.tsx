import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, controlHeight, hitSlopFor, iconSize, pressedStyles, textStyles, radii, spacing } from "../../theme";
import type { IconName } from "./icons";

// primary: filled. secondary: outlined. subtle: quiet outline for "cancel".
// text / destructive: no frame, for links and destructive links. dashed: "add another row".
export type ButtonVariant = "primary" | "secondary" | "subtle" | "text" | "destructive" | "dashed";
export type ButtonSize = keyof typeof controlHeight;

type Props = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  isLoading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

const CONTENT_COLOR_BY_VARIANT: Record<ButtonVariant, string> = {
  primary: colors.linenCream,
  secondary: colors.roastedBean,
  subtle: colors.onSurface,
  text: colors.dustyRose,
  destructive: colors.error,
  dashed: colors.roastedBean,
};

export function Button({ label, onPress, variant = "primary", size = "md", icon, isLoading = false, disabled = false, style }: Props) {
  const isFramed = variant !== "text" && variant !== "destructive";
  const isBlocked = disabled || isLoading;
  const contentColor = CONTENT_COLOR_BY_VARIANT[variant];
  return (
    <Pressable
      style={({ pressed }) => [styles.base, styles[size], styles[variant], pressed && pressedStyles.dim, isBlocked && styles.disabled, style]}
      onPress={onPress}
      disabled={isBlocked}
      hitSlop={hitSlopFor(controlHeight[size])}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isBlocked, busy: isLoading }}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color={contentColor} />
      ) : (
        <>
          {icon ? <MaterialIcons name={icon} size={iconSize.sm} color={contentColor} /> : null}
          <Text style={[styles.label, isFramed && styles.boldLabel, { color: contentColor }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    borderRadius: radii.pill,
  },
  lg: {
    height: controlHeight.lg,
    paddingHorizontal: spacing.xxl,
  },
  md: {
    height: controlHeight.md,
    paddingHorizontal: spacing.lg,
  },
  sm: {
    height: controlHeight.sm,
    paddingHorizontal: spacing.md,
  },
  primary: {
    backgroundColor: colors.roastedBean,
  },
  secondary: {
    borderWidth: 1,
    borderColor: colors.roastedBean,
  },
  subtle: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  text: {
    paddingHorizontal: 0,
  },
  destructive: {
    paddingHorizontal: 0,
  },
  dashed: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.outlineVariant,
  },
  disabled: {
    opacity: 0.5,
  },
  label: textStyles.body,
  boldLabel: {
    fontWeight: "700",
  },
});
