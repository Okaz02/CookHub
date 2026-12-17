import { StyleSheet, TextInput, View } from "react-native";
import { colors } from "../../theme";
import { useDelayedBlur } from "../../hooks/useDelayedBlur";
import { UnitChips } from "./UnitChips";
import { useController } from "react-hook-form";

type Props = {
  name: string;
};

export function AmountField({ name }: Props) {
  const {
    field: { value: amountText, onChange: changeAmountText },
  } = useController<Record<string, string>>({ name });
  const amountFocus = useDelayedBlur<true>();
  const isFocused = amountFocus.focusedField !== null;

  return (
    <View style={styles.field}>
      <TextInput
        style={[styles.input, isFocused && styles.focused]}
        value={amountText}
        onChangeText={changeAmountText}
        onFocus={() => amountFocus.focusField(true)}
        onBlur={amountFocus.blurAfterDelay}
        placeholder="200g、大さじ1"
        placeholderTextColor={colors.outline}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {isFocused ? (
        <UnitChips
          amountText={amountText}
          onChangeAmountText={(chosenAmountText) => {
            changeAmountText(chosenAmountText);
            amountFocus.clearFocusNow();
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 2,
    width: 0,
    gap: 4,
  },
  input: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    fontSize: 12,
    color: colors.onSurface,
  },
  focused: {
    borderColor: colors.dustyRose,
  },
});
