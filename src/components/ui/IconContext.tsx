import { ReactNode } from "react";
import { Text, View, StyleSheet } from "react-native";
import type { IconName } from "./icons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, textStyles, spacing } from "../../theme";
import { Card } from "./Card";

type Props = {
  icon: IconName;
  title: string;
  children: ReactNode;
};

export function IconContext({ icon, title, children }: Props) {
  return (
    <Card>
      <View style={styles.feature}>
        <MaterialIcons name={icon} size={24} color={colors.mutedForest} />
        <View style={styles.featureText}>
          <Text style={styles.featureTitle}>{title}</Text>
          <Text style={styles.featureBody}>{children}</Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  feature: {
    flexDirection: "row",
    gap: spacing.md,
  },
  featureText: {
    flex: 1,
    gap: spacing.xs,
  },
  featureTitle: textStyles.bodyStrong,
  featureBody: {
    ...textStyles.meta,
    lineHeight: 16,
  },
});
