import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, textStyles, spacing } from "../../theme";
import { EmptyState } from "./EmptyState";

type Props = {
  title: string;
  count?: number;
  action?: ReactNode;
  emptyMessage?: string;
  children?: ReactNode;
};

// A titled block; `empty` is shown when it has no children.
export function Section({ title, count, action, emptyMessage, children }: Props) {
  const hasContent = Array.isArray(children) ? children.flat().some(Boolean) : Boolean(children);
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
      {!hasContent && emptyMessage ? <EmptyState icon="inbox">{emptyMessage}</EmptyState> : null}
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
