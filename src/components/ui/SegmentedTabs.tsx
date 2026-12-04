import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";

type Props<K extends string> = {
  tabs: { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
};

export function SegmentedTabs<K extends string>({ tabs, value, onChange }: Props<K>) {
  return (
    <View style={styles.row}>
      {tabs.map((tab) => {
        const active = tab.key === value;
        return (
          <Pressable key={tab.key} style={[styles.tab, active && styles.tabActive]} onPress={() => onChange(tab.key)}>
            <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabActive: {
    borderBottomColor: colors.primary,
  },
  label: {
    fontSize: 13,
    color: colors.outline,
  },
  labelActive: {
    color: colors.primary,
    fontWeight: "700",
  },
});
