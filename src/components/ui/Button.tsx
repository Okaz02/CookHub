import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import type { IconName } from "./icons";

// primary: filled. secondary: outlined. subtle: quiet outline for "cancel".
// text / danger: no frame, for links and destructive links. dashed: "add another row".
export type ButtonVariant = "primary" | "secondary" | "subtle" | "text" | "danger" | "dashed";
export type ButtonSize = "large" | "medium" | "small";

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
  danger: colors.error,
  dashed: colors.roastedBean,
};

export function Button({ label, onPress, variant = "primary", size = "medium", icon, isLoading = false, disabled = false, style }: Props) {
  const isFramed = variant !== "text" && variant !== "danger";
  const contentColor = CONTENT_COLOR_BY_VARIANT[variant];
  return (
    <Pressable
      style={[styles.base, isFramed && styles[size], styles[variant], (disabled || isLoading) && styles.disabled, style]}
      onPress={onPress}
      disabled={disabled || isLoading}
      accessibilityRole="button"
    >
      {isLoading ? (
        <ActivityIndicator size="small" color={contentColor} />
      ) : (
        <>
          {icon ? <MaterialIcons name={icon} size={size === "large" ? 20 : 18} color={contentColor} /> : null}
          <Text style={[styles.label, size === "large" ? styles.largeLabel : null, isFramed && styles.boldLabel, { color: contentColor }]}>{label}</Text>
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
    gap: 4,
  },
  large: {
    height: 48,
    paddingHorizontal: 24,
    borderRadius: 999,
  },
  medium: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  small: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 999,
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
    paddingVertical: 4,
  },
  danger: {
    paddingVertical: 4,
  },
  dashed: {
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.outlineVariant,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    fontSize: 12,
  },
  largeLabel: {
    fontSize: 14,
  },
  boldLabel: {
    fontWeight: "700",
  },
});
