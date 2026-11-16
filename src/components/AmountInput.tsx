import { StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from "react-native";
import { Picker } from "@react-native-picker/picker";
import { colors } from "../theme";
import { UNITS } from "../lib/api-recipe";

type Props = {
  amount: string;
  unit: string;
  onChangeAmount: (amount: string) => void;
  onChangeUnit: (unit: string) => void;
  style?: StyleProp<ViewStyle>;
};

// The number is typed; the unit is chosen from the platform's own picker.
export function AmountInput({ amount, unit, onChangeAmount, onChangeUnit, style }: Props) {
  return (
    <View style={[styles.row, style]}>
      <TextInput
        style={[styles.field, styles.amount]}
        value={amount}
        onChangeText={onChangeAmount}
        placeholder="分量"
        placeholderTextColor={colors.outline}
        keyboardType="numbers-and-punctuation"
      />
      <Picker
        style={[styles.field, styles.unit]}
        selectedValue={unit}
        onValueChange={(value) => onChangeUnit(String(value))}
        accessibilityLabel="単位"
      >
        <Picker.Item label="単位" value="" color={colors.outline} />
        {UNITS.map((item) => (
          <Picker.Item key={item.name} label={item.name} value={item.name} />
        ))}
      </Picker>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 6,
  },
  field: {
    height: 42,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    fontSize: 14,
    color: colors.onSurface,
  },
  amount: {
    flex: 1,
    width: 0,
  },
  unit: {
    flex: 1.5,
    width: 0,
    paddingHorizontal: 6,
  },
});
