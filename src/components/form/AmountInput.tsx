import { forwardRef, useState } from "react";
import { StyleSheet, TextInput, type StyleProp, type TextStyle } from "react-native";
import { colors } from "../../theme";
import { isKnownUnit, isReadableAmount, parseAmountText, UNITS, withUnit } from "../../lib/units";
import { Chip, ChipRow } from "../ui/Chip";

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  active?: boolean;
  style?: StyleProp<TextStyle>;
};

// Number and unit are typed together, the way they are read: "200g", "大さじ1", "少々".
export const AmountInput = forwardRef<TextInput, Props>(function AmountInput(
  { value, onChangeText, onFocus, onBlur, active = false, style },
  ref
) {
  const unreadable = !active && value.trim() !== "" && !isReadableAmount(value);
  return (
    <TextInput
      ref={ref}
      style={[styles.input, active && styles.active, unreadable && styles.unreadable, style]}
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
function typedMatches(unit: string | null): string[] {
  if (!unit || isKnownUnit(unit)) return [];
  const typed = unit.toLowerCase();
  return UNITS.map((item) => item.name).filter((name) => name.toLowerCase().startsWith(typed));
}

function commonUnits(unit: string | null): string[] {
  return unit && isKnownUnit(unit) && !COMMON_UNITS.includes(unit) ? [...COMMON_UNITS, unit] : COMMON_UNITS;
}

type ChipsProps = {
  text: string;
  onChange: (text: string) => void;
  // Called when the list is expanded, so the caller can keep it open after the field blurs.
  onExpand?: () => void;
};

// A shortcut for typing the unit; tapping the unit in use again leaves just the number.
export function UnitChips({ text, onChange, onExpand }: ChipsProps) {
  const [showAll, setShowAll] = useState(false);
  const { amount, unit } = parseAmountText(text);
  // Nothing to put a unit on yet: the chips wait until a number or the start of a unit is typed.
  if (amount === null && unit === null) return null;
  const matches = typedMatches(unit);
  const choices = matches.length > 0 ? matches : showAll ? UNITS.map((item) => item.name) : commonUnits(unit);
  return (
    <ChipRow>
      {choices.map((name) => (
        <Chip key={name} label={name} selected={name === unit} onPress={() => onChange(withUnit(text, name === unit ? "" : name))} />
      ))}
      {matches.length === 0 ? (
        <Chip
          label={showAll ? "閉じる" : "ほかの単位"}
          icon={showAll ? "expand-less" : "expand-more"}
          iconAtEnd
          onPress={() => {
            onExpand?.();
            setShowAll((prev) => !prev);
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
  active: {
    borderColor: colors.dustyRose,
  },
  unreadable: {
    borderColor: colors.error,
  },
});
