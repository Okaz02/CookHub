import { Pressable, StyleSheet, View } from "react-native";
import { colors, controlHeight, disabledStyle, hitSlopFor, pressedStyles, radii, spacing } from "@/theme";
import { Text } from "./Text";

type ChoiceOption<K extends string> = { key: K; label: string; disabled?: boolean };

type Props<K extends string> = {
  options: ChoiceOption<K>[];
  selectedKey: K;
  onSelect: (key: K) => void;
  variant?: "pills" | "tabs";
  disabled?: boolean;
};

export function ChoiceGroup<K extends string>({ options, selectedKey, onSelect, variant = "pills", disabled = false }: Props<K>) {
  const { look, height, groupRole, optionRole } = VARIANTS[variant];
  return (
    <View style={look.group} accessibilityRole={groupRole}>
      {options.map((option) => {
        const isSelected = option.key === selectedKey;
        const isBlocked = !isSelected && option.disabled;
        return (
          <Pressable
            key={option.key}
            style={({ hovered, pressed }) => [look.option, isSelected && look.selectedOption, (hovered || pressed) && pressedStyles.dim, (disabled || isBlocked) && disabledStyle]}
            onPress={() => !isSelected && onSelect(option.key)}
            disabled={disabled || isBlocked}
            hitSlop={hitSlopFor(height)}
            accessibilityRole={optionRole}
            accessibilityState={{ selected: isSelected, disabled: disabled || isBlocked }}
          >
            <Text preset="meta" style={[look.label, isSelected && look.selectedLabel]} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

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
  label: {
    color: colors.onSurfaceVariant,
  },
  selectedLabel: {
    color: colors.linenCream,
  },
});

const tabStyles = StyleSheet.create({
  group: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  option: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: "auto",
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
    color: colors.outline,
  },
  selectedLabel: {
    color: colors.roastedBean,
  },
});

const VARIANTS = {
  pills: { look: pillStyles, height: controlHeight.sm, groupRole: "radiogroup", optionRole: "radio" },
  tabs: { look: tabStyles, height: controlHeight.md, groupRole: "tablist", optionRole: "tab" },
} as const;
