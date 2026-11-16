import { forwardRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from "react-native";
import { colors } from "../theme";
import { isKnownUnit, isLeadingUnit, UNITS } from "../lib/api-recipe";
import { Chip, ChipRow } from "./Chip";
import { OriginMark } from "./IngredientInput";

type Props = {
  amount: string;
  unit: string;
  onChangeAmount: (amount: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  active?: boolean;
  style?: StyleProp<ViewStyle>;
};

// The number is typed; the unit is shown where it is read ("大さじ1", "200g") and picked with UnitPicker.
export const AmountInput = forwardRef<TextInput, Props>(function AmountInput(
  { amount, unit, onChangeAmount, onFocus, onBlur, active = false, style },
  ref
) {
  const unitLabel = unit ? <Text style={styles.unit}>{unit}</Text> : null;
  const ownUnit = unit !== "" && !isKnownUnit(unit) ? <OriginMark registered={false} /> : null;
  const leading = unit !== "" && isLeadingUnit(unit);
  return (
    <Pressable
      style={[styles.box, active && styles.boxActive, style]}
      onPress={() => (ref && "current" in ref ? ref.current?.focus() : undefined)}
    >
      {leading ? unitLabel : null}
      <TextInput
        ref={ref}
        style={styles.input}
        value={amount}
        onChangeText={onChangeAmount}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholder={unit ? "" : "分量"}
        placeholderTextColor={colors.outline}
        keyboardType="numbers-and-punctuation"
      />
      {leading ? null : unitLabel}
      {ownUnit}
    </Pressable>
  );
});

type PickerProps = {
  selected: string;
  onSelect: (unit: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
};

// Tapping the selected unit again clears it; a unit not in the list can be typed as the author's own.
export function UnitPicker({ selected, onSelect, onFocus, onBlur }: PickerProps) {
  const [own, setOwn] = useState("");
  const ownSelected = selected !== "" && !isKnownUnit(selected);

  function addOwn() {
    const unit = own.trim();
    if (unit) onSelect(unit);
    setOwn("");
  }

  return (
    <View style={styles.picker}>
      <ChipRow>
        {UNITS.map((item) => (
          <Chip
            key={item.name}
            label={item.name}
            selected={item.name === selected}
            onPress={() => onSelect(item.name === selected ? "" : item.name)}
          />
        ))}
        {ownSelected ? <Chip label={`${selected}（独自）`} selected onPress={() => onSelect("")} /> : null}
      </ChipRow>
      <View style={styles.ownRow}>
        <TextInput
          style={styles.ownInput}
          value={own}
          onChangeText={setOwn}
          onSubmitEditing={addOwn}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder="ほかの単位を入力（例：房）"
          placeholderTextColor={colors.outline}
          returnKeyType="done"
          submitBehavior="submit"
        />
        {own.trim() ? (
          <Pressable onPress={addOwn}>
            <Text style={styles.addText}>追加</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  boxActive: {
    borderColor: colors.dustyRose,
  },
  input: {
    flex: 1,
    minWidth: 24,
    height: "100%",
    fontSize: 14,
    color: colors.onSurface,
  },
  picker: {
    gap: 8,
  },
  ownRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  ownInput: {
    flex: 1,
    height: "100%",
    fontSize: 13,
    color: colors.onSurface,
  },
  addText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  unit: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.roastedBean,
  },
});
