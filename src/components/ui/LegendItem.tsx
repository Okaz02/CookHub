import { StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import type { IconName } from "./icons";

export function LegendItem({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.item}>
      <MaterialIcons name={icon} size={13} color={colors.mutedForest} />
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  text: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
});
