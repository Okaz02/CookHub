import { Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, textStyles, radii, spacing } from "../../theme";
import type { Kitchen } from "../../lib/api-user";
import { Chip } from "../ui/Chip";
import { ChipRow } from "../ui/ChipRow";
import { Card } from "../ui/Card";

type Props = {
  kitchen: Kitchen;
  isSelected?: boolean;
  onPress: () => void;
};

export function KitchenCard({ kitchen, isSelected = false, onPress }: Props) {
  return (
    <Pressable
      style={[styles.frame, isSelected && styles.selected]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
    >
      <Card>
        <View style={styles.kitchenSummary}>
          <View style={styles.header}>
            <MaterialIcons name="kitchen" size={24} color={colors.mutedForest} />
            <Text style={styles.name} numberOfLines={1}>
              {kitchen.name}
            </Text>
            {kitchen.servings ? <Text style={textStyles.meta}>{kitchen.servings}人分</Text> : null}
            <MaterialIcons name="chevron-right" size={24} color={colors.outline} />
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
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: radii.box,
    borderWidth: 2,
    borderColor: "transparent",
  },
  selected: {
    borderColor: colors.roastedBean,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  name: {
    ...textStyles.itemTitle,
    flex: 1,
    minWidth: 0,
  },
  kitchenSummary: {
    gap: spacing.sm,
  },
});
