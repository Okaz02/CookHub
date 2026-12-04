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
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

const TEXT_COLOR: Record<ButtonVariant, string> = {
  primary: colors.linenCream,
  secondary: colors.roastedBean,
  subtle: colors.onSurface,
  text: colors.dustyRose,
  danger: colors.error,
  dashed: colors.roastedBean,
};

export function Button({ label, onPress, variant = "primary", size = "medium", icon, loading = false, disabled = false, style }: Props) {
  const framed = variant !== "text" && variant !== "danger";
  const color = TEXT_COLOR[variant];
  return (
    <Pressable
      style={[styles.base, framed && styles[size], styles[variant], (disabled || loading) && styles.disabled, style]}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
    >
      {loading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <>
          {icon ? <MaterialIcons name={icon} size={size === "large" ? 20 : 16} color={color} /> : null}
          <Text style={[styles.label, size === "large" ? styles.largeLabel : null, framed && styles.boldLabel, { color }]}>{label}</Text>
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
    gap: 6,
  },
  large: {
    height: 48,
    paddingHorizontal: 24,
    borderRadius: 24,
  },
  medium: {
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 20,
  },
  small: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 16,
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
    fontSize: 13,
  },
  largeLabel: {
    fontSize: 15,
  },
  boldLabel: {
    fontWeight: "700",
  },
});
