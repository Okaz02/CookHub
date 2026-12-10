import { StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "../../theme";
import { clampServings, MAX_SERVINGS } from "../../lib/api-recipe";
import { IconButton } from "../ui/IconButton";

type Props = {
  servings: number | null;
  onChangeServings: (servings: number | null) => void;
  // Unset is a choice of its own ("指定なし"): going below 1 unsets, and × clears.
  isClearable?: boolean;
  // The number can also be typed, for large batches.
  isEditable?: boolean;
  buttonSize?: number;
};

// − / ＋ for a number of people. From unset, either button starts at 1.
export function ServingsStepper({ servings, onChangeServings, isClearable = false, isEditable = false, buttonSize = 32 }: Props) {
  const decreaseServings = () => {
    if (servings === null) onChangeServings(1);
    else if (servings > 1) onChangeServings(clampServings(servings - 1));
    else if (isClearable) onChangeServings(null);
  };
  const increaseServings = () => onChangeServings(servings === null ? 1 : clampServings(servings + 1));

  return (
    <View style={styles.stepper}>
      <IconButton icon="remove" label="1人減らす" size={buttonSize} onPress={decreaseServings} disabled={!isClearable && servings === 1} />
      {isEditable ? (
        <View style={styles.typed}>
          <TextInput
            style={styles.input}
            value={servings === null ? "" : String(servings)}
            onChangeText={(text) => {
              const typedDigits = text.replace(/[^0-9]/g, "").slice(0, String(MAX_SERVINGS).length);
              onChangeServings(typedDigits ? clampServings(Number(typedDigits)) : null);
            }}
            placeholder="-"
            placeholderTextColor={colors.outline}
            keyboardType="number-pad"
          />
          <Text style={styles.value}>人分</Text>
        </View>
      ) : (
        <Text style={[styles.value, servings === null && styles.unset]}>{servings === null ? "指定なし" : `${servings}人分`}</Text>
      )}
      <IconButton icon="add" label="1人増やす" size={buttonSize} onPress={increaseServings} />
      {isClearable && servings !== null ? (
        <IconButton icon="close" label="人数の指定をやめる" variant="plain" color={colors.outline} onPress={() => onChangeServings(null)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  typed: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  input: {
    width: 52,
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    textAlign: "center",
    color: colors.onSurface,
  },
  value: {
    minWidth: 48,
    textAlign: "center",
    fontSize: 12,
    color: colors.onSurface,
  },
  unset: {
    color: colors.onSurfaceVariant,
  },
});
