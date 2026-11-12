import { Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import type { Kitchen } from "../lib/api-user";

export const KITCHEN_COLORS = [colors.roastedBean, colors.mutedForest, colors.dustyRose, colors.secondary, colors.primary];

type Props = {
  kitchen: Kitchen;
  index: number;
  selected?: boolean;
  onPress: () => void;
  width?: number;
};

export function KitchenCard({ kitchen, index, selected = false, onPress, width = 220 }: Props) {
  const setup = [...kitchen.heat_sources, ...kitchen.tools];
  return (
    <Pressable
      style={[
        styles.card,
        { width, minHeight: width / 1.6, backgroundColor: KITCHEN_COLORS[index % KITCHEN_COLORS.length] },
        selected && styles.selected,
      ]}
      onPress={onPress}
    >
      <View style={styles.top}>
        <MaterialIcons name="kitchen" size={20} color={colors.linenCream} />
        {selected ? <MaterialIcons name="check-circle" size={20} color={colors.linenCream} /> : null}
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {kitchen.name}
      </Text>
      <Text style={styles.setup} numberOfLines={2}>
        {setup.length > 0 ? setup.join(" ・ ") : "環境を登録してください"}
      </Text>
      <Text style={styles.servings}>{kitchen.servings ? `${kitchen.servings}人分で表示` : "人数はレシピのまま"}</Text>
    </Pressable>
  );
}

export function AddKitchenCard({ onPress, width = 220 }: { onPress: () => void; width?: number }) {
  return (
    <Pressable style={[styles.card, styles.add, { width, minHeight: width / 1.6 }]} onPress={onPress}>
      <MaterialIcons name="add" size={24} color={colors.roastedBean} />
      <Text style={styles.addText}>マイキッチンを登録</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 6,
    padding: 14,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: "transparent",
  },
  selected: {
    borderColor: colors.dustyRose,
  },
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  name: {
    marginTop: "auto",
    fontSize: 20,
    fontWeight: "700",
    color: colors.linenCream,
  },
  setup: {
    fontSize: 12,
    color: colors.linenCream,
    opacity: 0.9,
  },
  servings: {
    fontSize: 11,
    color: colors.linenCream,
    opacity: 0.75,
  },
  add: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
  },
  addText: {
    fontSize: 13,
    color: colors.roastedBean,
  },
});
