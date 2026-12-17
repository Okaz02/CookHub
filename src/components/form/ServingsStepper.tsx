import { useController } from "react-hook-form";
import { StyleSheet, Text, View } from "react-native";
import { colors, textStyles, spacing } from "../../theme";
import { clampServings, MAX_SERVINGS } from "../../lib/api-recipe";
import { IconButton } from "../ui/IconButton";
import { InputBox } from "../ui/InputBox";

type Props = {
  name: string;
  // Unset is a choice of its own ("指定なし"): going below 1 unsets, and × clears.
  isClearable?: boolean;
  // The number can also be typed, for large batches.
  isEditable?: boolean;
};

// − / ＋ for a number of people. From unset, either button starts at 1.
export function ServingsStepper({ name, isClearable = false, isEditable = false }: Props) {
  const {
    field: { value: servings, onChange: onChangeServings },
  } = useController<Record<string, number | null>>({ name });
  const decreaseServings = () => {
    if (servings === null) onChangeServings(1);
    else if (servings > 1) onChangeServings(clampServings(servings - 1));
    else if (isClearable) onChangeServings(null);
  };
  const increaseServings = () => onChangeServings(servings === null ? 1 : clampServings(servings + 1));

  return (
    <View style={styles.stepper}>
      <IconButton icon="remove" label="1人減らす" onPress={decreaseServings} disabled={!isClearable && servings === 1} />
      {isEditable ? (
        <View style={styles.typed}>
          <InputBox
            style={styles.typedBox}
            inputStyle={styles.typedInput}
            value={servings === null ? "" : String(servings)}
            onChangeText={(text) => {
              const typedDigits = text.replace(/[^0-9]/g, "").slice(0, String(MAX_SERVINGS).length);
              onChangeServings(typedDigits ? clampServings(Number(typedDigits)) : null);
            }}
            placeholder="-"
            keyboardType="number-pad"
          />
          <Text style={styles.value}>人分</Text>
        </View>
      ) : (
        <Text style={[styles.value, servings === null && styles.unset]}>{servings === null ? "指定なし" : `${servings}人分`}</Text>
      )}
      <IconButton icon="add" label="1人増やす" onPress={increaseServings} />
      {isClearable && servings !== null ? (
        <IconButton icon="close" label="人数の指定をやめる" onPress={() => onChangeServings(null)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  typed: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  typedBox: {
    width: 52,
  },
  typedInput: {
    textAlign: "center",
  },
  value: {
    ...textStyles.body,
    minWidth: 48,
    textAlign: "center",
  },
  unset: {
    color: colors.onSurfaceVariant,
  },
});
