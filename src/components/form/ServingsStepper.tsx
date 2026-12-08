import { StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "../../theme";
import { clampServings, MAX_SERVINGS } from "../../lib/api-recipe";
import { IconButton } from "../ui/IconButton";

type Props = {
  value: number | null;
  onChange: (servings: number | null) => void;
  // Unset is a choice of its own ("指定なし"): going below 1 unsets, and × clears.
  clearable?: boolean;
  // The number can also be typed, for large batches.
  editable?: boolean;
  size?: number;
};

// − / ＋ for a number of people. From unset, either button starts at 1.
export function ServingsStepper({ value, onChange, clearable = false, editable = false, size = 32 }: Props) {
  const decrease = () => {
    if (value === null) onChange(1);
    else if (value > 1) onChange(clampServings(value - 1));
    else if (clearable) onChange(null);
  };
  const increase = () => onChange(value === null ? 1 : clampServings(value + 1));

  return (
    <View style={styles.stepper}>
      <IconButton icon="remove" label="1人減らす" size={size} onPress={decrease} disabled={!clearable && value === 1} />
      {editable ? (
        <View style={styles.typed}>
          <TextInput
            style={styles.input}
            value={value === null ? "" : String(value)}
            onChangeText={(text) => {
              const digits = text.replace(/[^0-9]/g, "").slice(0, String(MAX_SERVINGS).length);
              onChange(digits ? clampServings(Number(digits)) : null);
            }}
            placeholder="-"
            placeholderTextColor={colors.outline}
            keyboardType="number-pad"
          />
          <Text style={styles.value}>人分</Text>
        </View>
      ) : (
        <Text style={[styles.value, value === null && styles.unset]}>{value === null ? "指定なし" : `${value}人分`}</Text>
      )}
      <IconButton icon="add" label="1人増やす" size={size} onPress={increase} />
      {clearable && value !== null ? (
        <IconButton icon="close" label="人数の指定をやめる" variant="plain" color={colors.outline} onPress={() => onChange(null)} />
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
    gap: 6,
  },
  input: {
    width: 52,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    textAlign: "center",
    color: colors.onSurface,
  },
  value: {
    minWidth: 48,
    textAlign: "center",
    fontSize: 14,
    color: colors.onSurface,
  },
  unset: {
    color: colors.onSurfaceVariant,
  },
});
