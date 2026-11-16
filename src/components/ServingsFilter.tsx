import { Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import { clampServings } from "../lib/api-recipe";
import { Chip } from "./Chip";

const DEFAULT_SERVINGS = 2;

type Props = {
  value: number | null;
  onChange: (servings: number | null) => void;
};

// A servings stepper that can also be left unset; going below 1 unsets it.
export function ServingsFilter({ value, onChange }: Props) {
  if (value === null) {
    return <Chip label="指定する" icon="add" iconAtEnd onPress={() => onChange(DEFAULT_SERVINGS)} />;
  }
  return (
    <View style={styles.stepper}>
      <Pressable style={styles.button} onPress={() => onChange(value > 1 ? clampServings(value - 1) : null)}>
        <MaterialIcons name="remove" size={14} color={colors.roastedBean} />
      </Pressable>
      <Text style={styles.value}>{value}人分</Text>
      <Pressable style={styles.button} onPress={() => onChange(clampServings(value + 1))}>
        <MaterialIcons name="add" size={14} color={colors.roastedBean} />
      </Pressable>
      <Pressable onPress={() => onChange(null)} hitSlop={6} accessibilityLabel="人数の指定をやめる">
        <MaterialIcons name="close" size={16} color={colors.outline} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  button: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  value: {
    fontSize: 14,
    color: colors.onSurface,
  },
});
