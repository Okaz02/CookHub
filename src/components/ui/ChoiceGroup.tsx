import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";

export type ChoiceOption<K extends string> = { key: K; label: string; disabled?: boolean };

type Props<K extends string> = {
  options: ChoiceOption<K>[];
  selectedKey: K;
  onSelect: (key: K) => void;
  // pills: a small rounded switch that sits beside other things.
  // tabs: full-width tabs underlined at the selected one, above the content they switch.
  appearance?: "pills" | "tabs";
  disabled?: boolean;
};

// One choice out of a few options.
export function ChoiceGroup<K extends string>({ options, selectedKey, onSelect, appearance = "pills", disabled = false }: Props<K>) {
  const look = appearance === "tabs" ? tabStyles : pillStyles;
  return (
    <View style={look.group} accessibilityRole={appearance === "tabs" ? "tablist" : "radiogroup"}>
      {options.map((option) => {
        const isSelected = option.key === selectedKey;
        const isBlocked = !isSelected && option.disabled;
        return (
          <Pressable
            key={option.key}
            style={[look.option, isSelected && look.selectedOption]}
            onPress={() => !isSelected && onSelect(option.key)}
            disabled={disabled || isBlocked}
            accessibilityRole={appearance === "tabs" ? "tab" : "radio"}
            accessibilityState={{ selected: isSelected, disabled: disabled || isBlocked }}
          >
            <Text style={[look.label, isSelected && look.selectedLabel, isBlocked && styles.blockedLabel]} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  blockedLabel: {
    color: colors.outlineVariant,
  },
});

const pillStyles = StyleSheet.create({
  group: {
    flexDirection: "row",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    overflow: "hidden",
  },
  option: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: colors.surfaceContainerLowest,
  },
  selectedOption: {
    backgroundColor: colors.roastedBean,
  },
  label: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  selectedLabel: {
    color: colors.linenCream,
    fontWeight: "700",
  },
});

const tabStyles = StyleSheet.create({
  group: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  option: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  selectedOption: {
    borderBottomColor: colors.primary,
  },
  label: {
    fontSize: 13,
    color: colors.outline,
  },
  selectedLabel: {
    color: colors.primary,
    fontWeight: "700",
  },
});
