import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, controlHeight, hitSlopFor, iconSize, pressedStyles, radii } from "../../theme";
import type { IconName } from "./icons";

type Props = {
  icon: IconName;
  onPress: () => void;
  label: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({ icon, onPress, label, disabled = false, style }: Props) {
  const iconColor = disabled ? colors.outlineVariant : colors.roastedBean;
  return (
    <Pressable
      style={({ pressed }) => [styles.button, pressed && pressedStyles.highlight, style]}
      onPress={onPress}
      disabled={disabled}
      hitSlop={hitSlopFor(controlHeight.md)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      <MaterialIcons name={icon} size={iconSize.md} color={iconColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: controlHeight.md,
    height: controlHeight.md,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
});
