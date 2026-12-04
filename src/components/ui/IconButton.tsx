import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import type { IconName } from "./icons";

type Props = {
  icon: IconName;
  onPress: () => void;
  label: string;
  // outlined: round with a thin ring. filled: round and dark. tonal: round and grey, a quiet but
  // clearly separate target inside a tappable row. plain: just the icon.
  variant?: "outlined" | "filled" | "tonal" | "plain";
  size?: number;
  color?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({ icon, onPress, label, variant = "outlined", size = 26, color, disabled = false, style }: Props) {
  const iconColor = disabled ? colors.outlineVariant : color ?? (variant === "filled" ? colors.linenCream : colors.roastedBean);
  return (
    <Pressable
      style={[
        styles.base,
        variant !== "plain" && { width: size, height: size, borderRadius: size / 2 },
        styles[variant],
        style,
      ]}
      onPress={onPress}
      disabled={disabled}
      hitSlop={variant === "plain" ? 6 : 0}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <MaterialIcons name={icon} size={variant === "plain" ? 18 : Math.round(size * 0.55)} color={iconColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
  },
  outlined: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  filled: {
    backgroundColor: colors.roastedBean,
  },
  tonal: {
    backgroundColor: colors.surfaceContainerHigh,
  },
  plain: {
    padding: 2,
  },
});
