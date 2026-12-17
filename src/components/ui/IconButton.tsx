import { Pressable, StyleSheet } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, radii } from "../../theme";
import type { IconName } from "./icons";

type Props = {
  icon: IconName;
  onPress: () => void;
  label: string;
  disabled?: boolean;
};

export function IconButton({ icon, onPress, label, disabled = false }: Props) {
  const iconColor = disabled ? colors.outlineVariant : colors.roastedBean;
  return (
    <Pressable
      style={({ hovered, pressed }) => [styles.button, (hovered || pressed) && styles.buttonTouched]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      <MaterialIcons name={icon} size={20} color={iconColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonTouched: {
    backgroundColor: `${colors.roastedBean}29`,
  },
});
