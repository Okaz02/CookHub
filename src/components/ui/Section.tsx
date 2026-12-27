import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, textStyles, spacing } from "../../theme";

type Props = {
  title: string;
  count?: number;
  action?: ReactNode;
  children: ReactNode;
};

export function Section({ title, count, action, children }: Props) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title}>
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
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  title: {
    ...textStyles.heading,
    flexShrink: 1,
  },
  count: {
    fontWeight: "400",
    color: colors.outline,
  },
});
