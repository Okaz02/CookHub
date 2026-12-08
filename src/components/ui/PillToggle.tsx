import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";

export type PillOption<K extends string> = { key: K; label: string; disabled?: boolean };

type Props<K extends string> = {
  options: PillOption<K>[];
  selectedKey: K;
  onSelect: (key: K) => void;
  disabled?: boolean;
};

export function PillToggle<K extends string>({ options, selectedKey, onSelect, disabled = false }: Props<K>) {
  return (
    <View style={styles.group}>
      {options.map((option) => {
        const isSelected = option.key === selectedKey;
        const isBlocked = !isSelected && option.disabled;
        return (
          <Pressable
            key={option.key}
            style={[styles.option, isSelected && styles.active]}
            onPress={() => !isSelected && onSelect(option.key)}
            disabled={disabled || isBlocked}
          >
            <Text style={[styles.text, isSelected && styles.activeText, isBlocked && styles.blockedText]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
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
  active: {
    backgroundColor: colors.roastedBean,
  },
  text: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  activeText: {
    color: colors.linenCream,
    fontWeight: "700",
  },
  blockedText: {
    color: colors.outlineVariant,
  },
});
