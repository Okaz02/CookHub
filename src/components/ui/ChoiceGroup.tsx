import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, controlHeight, hitSlopFor, pressedStyles, textStyles, radii, spacing } from "../../theme";

export type ChoiceOption<K extends string> = { key: K; label: string; disabled?: boolean };

type Props<K extends string> = {
  options: ChoiceOption<K>[];
  selectedKey: K;
  onSelect: (key: K) => void;
  // pills: a small rounded switch that sits beside other things.
  // tabs: full-width tabs underlined at the selected one, above the content they switch.
  variant?: "pills" | "tabs";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

// One choice out of a few options.
export function ChoiceGroup<K extends string>({ options, selectedKey, onSelect, variant = "pills", disabled = false, style }: Props<K>) {
  const look = variant === "tabs" ? tabStyles : pillStyles;
  return (
    <View style={[look.group, style]} accessibilityRole={variant === "tabs" ? "tablist" : "radiogroup"}>
      {options.map((option) => {
        const isSelected = option.key === selectedKey;
        const isBlocked = !isSelected && option.disabled;
        return (
          <Pressable
            key={option.key}
            style={({ pressed }) => [look.option, isSelected && look.selectedOption, pressed && pressedStyles.dim]}
            onPress={() => !isSelected && onSelect(option.key)}
            disabled={disabled || isBlocked}
            hitSlop={hitSlopFor(variant === "tabs" ? controlHeight.md : controlHeight.sm)}
            accessibilityRole={variant === "tabs" ? "tab" : "radio"}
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
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  option: {
    height: controlHeight.sm,
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
    borderRadius: radii.pill,
  },
  selectedOption: {
    backgroundColor: colors.roastedBean,
  },
  label: textStyles.meta,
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
    height: controlHeight.md,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  selectedOption: {
    borderBottomColor: colors.roastedBean,
  },
  label: {
    ...textStyles.meta,
    color: colors.outline,
  },
  selectedLabel: {
    color: colors.roastedBean,
    fontWeight: "700",
  },
});
