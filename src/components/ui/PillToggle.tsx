import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";

export type PillOption<K extends string> = { key: K; label: string; disabled?: boolean };

type Props<K extends string> = {
  options: PillOption<K>[];
  value: K;
  onChange: (key: K) => void;
  disabled?: boolean;
};

export function PillToggle<K extends string>({ options, value, onChange, disabled = false }: Props<K>) {
  return (
    <View style={styles.group}>
      {options.map((option) => {
        const active = option.key === value;
        const blocked = !active && option.disabled;
        return (
          <Pressable
            key={option.key}
            style={[styles.option, active && styles.active]}
            onPress={() => !active && onChange(option.key)}
            disabled={disabled || blocked}
          >
            <Text style={[styles.text, active && styles.activeText, blocked && styles.blockedText]}>{option.label}</Text>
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
