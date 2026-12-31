import { Pressable, StyleSheet } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, controlHeight, disabledStyle, hitSlopFor, iconSize, pressedStyles, radii } from "../../theme";
import type { IconName } from "./icons";

type Props = {
  icon: IconName;
  onPress: () => void;
  label: string;
  size?: "sm" | "md";
  disabled?: boolean;
};

export function IconButton({ icon, onPress, label, size = "md", disabled = false }: Props) {
  return (
    <Pressable
      style={({ hovered, pressed }) => [styles.button, styles[size], (hovered || pressed) && pressedStyles.highlight, disabled && disabledStyle]}
      onPress={onPress}
      disabled={disabled}
      hitSlop={hitSlopFor(controlHeight[size])}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      <MaterialIcons name={icon} size={iconSize[size]} color={colors.roastedBean} />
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
