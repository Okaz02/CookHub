import type { ReactElement, ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, radii, spacing, iconSize } from "../../theme";
import { Text } from "./Text";
import type { IconName } from "./icons";

type Props = {
  icon: IconName;
  children: ReactNode;
};

export function EmptyState({ icon, children }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.icon}>
        <MaterialIcons name={icon} size={iconSize.md} color={colors.mutedForest} />
      </View>
      <Text preset="itemTitle" style={styles.title}>{children}</Text>
    </View>
  );
}

export function rowsOrEmptyState(rows: ReactElement[], icon: IconName, emptyMessage: string): ReactElement[] {
  return rows.length > 0 ? rows : [<EmptyState key="empty" icon={icon}>{emptyMessage}</EmptyState>];
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  icon: {
    alignItems: "center",
    justifyContent: "center",
    width: 48,
    height: 48,
    marginBottom: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.secondaryContainer,
  },
  title: {
    textAlign: "center",
  },
});
