import { Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, textStyles } from "../../theme";
import type { Kitchen } from "../../lib/api-user";
import { Chip, ChipRow } from "../ui/Chip";

type Props = {
  kitchen: Kitchen;
  isSelected?: boolean;
  onPress: () => void;
};

export function KitchenCard({ kitchen, isSelected = false, onPress }: Props) {
  return (
    <Pressable style={[styles.card, isSelected && styles.selected]} onPress={onPress}>
      <View style={styles.header}>
        <MaterialIcons name="kitchen" size={20} color={colors.mutedForest} />
        <Text style={styles.name} numberOfLines={1}>
          {kitchen.name}
        </Text>
        {kitchen.servings ? <Text style={textStyles.meta}>{kitchen.servings}人分</Text> : null}
        <MaterialIcons name="chevron-right" size={20} color={colors.outline} />
      </View>
      {kitchen.tools.length > 0 ? (
        <ChipRow>
          {kitchen.tools.map((toolName) => (
            <Chip key={toolName} label={toolName} />
          ))}
        </ChipRow>
      ) : (
        <Text style={textStyles.meta}>持っている器具を登録してください</Text>
      )}
    </Pressable>
  );
}

export function AddKitchenCard({ onPress }: { onPress: () => void }) {
  return (
    <Pressable style={[styles.card, styles.add]} onPress={onPress}>
      <MaterialIcons name="add" size={20} color={colors.roastedBean} />
      <Text style={styles.addText}>マイキッチンを登録</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: colors.surfaceContainerLow,
  },
  selected: {
    borderColor: colors.roastedBean,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  name: {
    ...textStyles.itemTitle,
    flex: 1,
    minWidth: 0,
  },
  add: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.outlineVariant,
    backgroundColor: "transparent",
  },
  addText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.roastedBean,
  },
});
