import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { colors, spacing } from "../../theme";
import { Text } from "./Text";

type Props = {
  title: string;
  count?: number;
  action?: ReactNode;
  children?: ReactNode;
};

export function Section({ title, count, action, children }: Props) {
  return (
    <View style={[styles.section, children === undefined && styles.headingRow]}>
      <View style={styles.header}>
        <Text preset="heading" style={styles.title}>
          {title}
          {count === undefined ? "" : <Text style={styles.count}> {count}</Text>}
        </Text>
        {action}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  headingRow: {
    paddingTop: spacing.sm,
  },
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  title: {
    flexShrink: 1,
  },
  count: {
    fontWeight: "400",
    color: colors.outline,
  },
});
