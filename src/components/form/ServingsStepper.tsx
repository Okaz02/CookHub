import { useController } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { colors, spacing } from "@/theme";
import { Text } from "@/components/ui/Text";
import { clampServings, MAX_SERVINGS } from "@/lib/api-recipe";
import { IconButton } from "@/components/ui/IconButton";
import { InputBox } from "@/components/ui/InputBox";

type Props = {
  variant?: "plain" | "typed" | "clearable";
};

export function ServingsStepper({ variant = "plain" }: Props) {
  const isClearable = variant === "clearable";
  const {
    field: { value: servings, onChange: onChangeServings },
  } = useController<Record<string, number | null>>({ name: "servings" });

  function decreaseServings() {
    if (servings === null) return onChangeServings(1);
    if (servings > 1) return onChangeServings(clampServings(servings - 1));
    if (isClearable) onChangeServings(null);
  }

  const increaseServings = () => onChangeServings(servings === null ? 1 : clampServings(servings + 1));

  function changeTypedServings(typedText: string) {
    const typedDigits = typedText.replace(/[^0-9]/g, "").slice(0, String(MAX_SERVINGS).length);
    onChangeServings(typedDigits ? clampServings(Number(typedDigits)) : null);
  }

  const servingsLabel = servings === null ? "指定なし" : `${servings}人分`;

  return (
    <View style={styles.stepper}>
      <IconButton icon="remove" label="1人減らす" onPress={decreaseServings} disabled={!isClearable && servings === 1} />
      {variant === "typed" && (
        <View style={styles.typed}>
          <InputBox
            style={styles.typedBox}
            inputStyle={styles.typedInput}
            value={servings?.toString() ?? ""}
            onChangeText={changeTypedServings}
            placeholder="-"
            keyboardType="number-pad"
          />
          <Text preset="body" style={styles.value}>人分</Text>
        </View>
      )}
      {variant !== "typed" && (
        <Text preset="body" style={[styles.value, servings === null && styles.unset]}>
          {servingsLabel}
        </Text>
      )}
      <IconButton icon="add" label="1人増やす" onPress={increaseServings} />
      {isClearable && servings !== null && <IconButton icon="close" label="人数の指定をやめる" onPress={() => onChangeServings(null)} />}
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
    minWidth: 48,
    textAlign: "center",
  },
  unset: {
    color: colors.onSurfaceVariant,
  },
});
