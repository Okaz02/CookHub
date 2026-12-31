import { ActivityIndicator, StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, iconSize, radii } from "../../theme";
import type { IconName } from "./icons";

type Props = {
  icon: IconName;
  label?: string;
  isBusy?: boolean;
};

export function ImageBadge({ icon, label, isBusy = false }: Props) {
  return (
    <View style={styles.badge} accessibilityLabel={label}>
      {isBusy ? <ActivityIndicator size="small" color={colors.linenCream} /> : <MaterialIcons name={icon} size={iconSize.sm} color={colors.linenCream} />}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: iconSize.md,
    height: iconSize.md,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.badgeOnImage,
  },
});
