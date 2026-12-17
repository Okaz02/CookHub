import { StyleSheet } from "react-native";
import { useController } from "react-hook-form";
import { InputWithSuggestions } from "./InputWithSuggestions";
import { UnitChips } from "./UnitChips";

type Props = {
  name: string;
};

export function AmountField({ name }: Props) {
  const {
    field: { value: amountText, onChange: changeAmountText },
  } = useController<Record<string, string>>({ name });

  return (
    <InputWithSuggestions
      style={styles.field}
      value={amountText}
      onChangeText={changeAmountText}
      placeholder="200g、大さじ1"
      autoCapitalize="none"
      autoCorrect={false}
      renderSuggestions={(closeSuggestions) => (
        <UnitChips
          amountText={amountText}
          onChangeAmountText={(chosenAmountText) => {
            changeAmountText(chosenAmountText);
            closeSuggestions();
          }}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 2,
    width: 0,
  },
});
