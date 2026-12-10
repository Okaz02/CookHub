import { ReactNode } from "react";
import { Text, View, StyleSheet } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import type { IconName } from "./icons";

type Props = {
  icon: IconName;
  title: string;
  children: ReactNode;
};

export function IconContext({ icon, title, children }: Props) {
  return (
    <View style={styles.feature}>
      <MaterialIcons name={icon} size={24} color={colors.mutedForest} />
      <View style={styles.featureText}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureBody}>{children}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  feature: {
    flexDirection: "row",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  featureText: {
    flex: 1,
    gap: 4,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onSurface,
  },
  featureBody: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.onSurfaceVariant,
  },
});
