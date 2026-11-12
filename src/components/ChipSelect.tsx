import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";

type Props = {
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
};

export function ChipSelect({ options, selected, onChange }: Props) {
  const all = [...options, ...selected.filter((value) => !options.includes(value))];

  function toggle(value: string) {
    onChange(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]);
  }

  return (
    <View style={styles.chips}>
      {all.map((value) => {
        const isSelected = selected.includes(value);
        return (
          <Pressable key={value} style={[styles.chip, isSelected && styles.chipSelected]} onPress={() => toggle(value)}>
            <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{value}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  chipSelected: {
    backgroundColor: colors.roastedBean,
    borderColor: colors.roastedBean,
  },
  chipText: {
    fontSize: 13,
    color: colors.onSurface,
  },
  chipTextSelected: {
    color: colors.linenCream,
  },
});
