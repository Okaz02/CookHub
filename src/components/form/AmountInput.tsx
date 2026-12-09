import { forwardRef, useState } from "react";
import { StyleSheet, TextInput, type StyleProp, type TextStyle } from "react-native";
import { colors } from "../../theme";
import { isKnownUnit, parseAmountText, UNITS, amountTextWithUnit } from "../../lib/units";
import { Chip, ChipRow } from "../ui/Chip";

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  isFocused?: boolean;
  style?: StyleProp<TextStyle>;
};

// Number and unit are typed together, the way they are read: "200g", "大さじ1", "少々".
export const AmountInput = forwardRef<TextInput, Props>(function AmountInput(
  { value, onChangeText, onFocus, onBlur, isFocused = false, style },
  ref
) {
  return (
    <TextInput
      ref={ref}
      style={[styles.input, isFocused && styles.focused, style]}
      value={value}
      onChangeText={onChangeText}
      onFocus={onFocus}
      onBlur={onBlur}
      placeholder="200g、大さじ1"
      placeholderTextColor={colors.outline}
      autoCapitalize="none"
      autoCorrect={false}
    />
  );
});

const COMMON_UNITS = ["g", "大さじ", "小さじ", "個", "mL", "少々", "適量"];

// Units starting with what is typed after the number ("200k" → kg); otherwise the common ones.
function unitsStartingWithTyped(unit: string | null): string[] {
  if (!unit || isKnownUnit(unit)) return [];
  const typedUnitLowercase = unit.toLowerCase();
  return UNITS.map((unitDefinition) => unitDefinition.name).filter((name) => name.toLowerCase().startsWith(typedUnitLowercase));
}

function commonUnitsIncluding(unit: string | null): string[] {
  return unit && isKnownUnit(unit) && !COMMON_UNITS.includes(unit) ? [...COMMON_UNITS, unit] : COMMON_UNITS;
}

type ChipsProps = {
  amountText: string;
  onChangeAmountText: (text: string) => void;
  // Called when the list is expanded, so the caller can keep it open after the field blurs.
  onExpand?: () => void;
};

// A shortcut for typing the unit; tapping the unit in use again leaves just the number.
export function UnitChips({ amountText, onChangeAmountText, onExpand }: ChipsProps) {
  const [isShowingAllUnits, setIsShowingAllUnits] = useState(false);
  const { amount, unit } = parseAmountText(amountText);
  // Nothing to put a unit on yet: the chips wait until a number or the start of a unit is typed.
  if (amount === null && unit === null) return null;
  const matchingUnits = unitsStartingWithTyped(unit);
  const unitChoices = matchingUnits.length > 0 ? matchingUnits : isShowingAllUnits ? UNITS.map((unitDefinition) => unitDefinition.name) : commonUnitsIncluding(unit);
  return (
    <ChipRow>
      {unitChoices.map((name) => (
        <Chip key={name} label={name} isSelected={name === unit} onPress={() => onChangeAmountText(amountTextWithUnit(amountText, name === unit ? "" : name))} />
      ))}
      {matchingUnits.length === 0 ? (
        <Chip
          label={isShowingAllUnits ? "閉じる" : "ほかの単位"}
          icon={isShowingAllUnits ? "expand-less" : "expand-more"}
          iconAtEnd
          onPress={() => {
            onExpand?.();
            setIsShowingAllUnits((wasShowingAllUnits) => !wasShowingAllUnits);
          }}
        />
      ) : null}
    </ChipRow>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    fontSize: 14,
    color: colors.onSurface,
  },
  focused: {
    borderColor: colors.dustyRose,
  },
});
