import { Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import type { IconName } from "./icons";

export type MenuItem = {
  key: string;
  label: string;
  icon: IconName;
  onPress: () => void;
  danger?: boolean;
};

// Settings-like actions, all in one shape so none looks more important than another.
export function MenuList({ items }: { items: MenuItem[] }) {
  return (
    <View style={styles.list}>
      {items.map((item, index) => {
        const color = item.danger ? colors.error : colors.onSurface;
        return (
          <Pressable
            key={item.key}
            style={[styles.row, index > 0 && styles.divider]}
            onPress={item.onPress}
            accessibilityRole="button"
          >
            <MaterialIcons name={item.icon} size={20} color={item.danger ? colors.error : colors.mutedForest} />
            <Text style={[styles.label, { color }]}>{item.label}</Text>
            {item.danger ? null : <MaterialIcons name="chevron-right" size={20} color={colors.outline} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    overflow: "hidden",
    borderRadius: 16,
    backgroundColor: colors.surfaceContainerLow,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 16,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.outlineVariant,
  },
  label: {
    flex: 1,
    fontSize: 15,
  },
});
