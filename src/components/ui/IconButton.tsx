import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, controlHeight, hitSlopFor, iconSize, pressedStyles, radii } from "../../theme";
import type { IconName } from "./icons";

type Props = {
  icon: IconName;
  onPress: () => void;
  label: string;
  size?: "sm" | "md";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({ icon, onPress, label, size = "md", disabled = false, style }: Props) {
  const iconColor = disabled ? colors.outlineVariant : colors.roastedBean;
  return (
    <Pressable
      style={({ pressed }) => [styles.button, styles[size], pressed && pressedStyles.highlight, style]}
      onPress={onPress}
      disabled={disabled}
      hitSlop={hitSlopFor(controlHeight[size])}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      <MaterialIcons name={icon} size={iconSize[size]} color={iconColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  sm: {
    width: controlHeight.sm,
    height: controlHeight.sm,
  },
  md: {
    width: controlHeight.md,
    height: controlHeight.md,
  },
});
