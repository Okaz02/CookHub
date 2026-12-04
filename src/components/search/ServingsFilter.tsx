import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";
import { clampServings } from "../../lib/api-recipe";
import { Chip } from "../ui/Chip";
import { IconButton } from "../ui/IconButton";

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
      <IconButton icon="remove" label="1人減らす" onPress={() => onChange(value > 1 ? clampServings(value - 1) : null)} />
      <Text style={styles.value}>{value}人分</Text>
      <IconButton icon="add" label="1人増やす" onPress={() => onChange(clampServings(value + 1))} />
      <IconButton icon="close" label="人数の指定をやめる" variant="plain" color={colors.outline} onPress={() => onChange(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  value: {
    fontSize: 14,
    color: colors.onSurface,
  },
});
