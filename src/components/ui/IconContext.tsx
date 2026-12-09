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
    gap: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surfaceContainerLow,
  },
  featureText: {
    flex: 1,
    gap: 4,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.onSurface,
  },
  featureBody: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.onSurfaceVariant,
  },
});
