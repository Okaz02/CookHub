import { Pressable, StyleSheet, Text } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import type { IconName } from "./icons";

type Props = {
  icon: IconName;
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
};

// An icon with a small caption, as used in action bars.
export function IconAction({ icon, label, onPress, active = false, disabled = false }: Props) {
  return (
    <Pressable style={styles.action} onPress={onPress} disabled={disabled}>
      <MaterialIcons name={icon} size={20} color={active ? colors.error : colors.roastedBean} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  action: {
    alignItems: "center",
    gap: 2,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  label: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
  },
});
