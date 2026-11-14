import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";

type Props = {
  title: string;
  count?: number;
  action?: ReactNode;
  empty?: string;
  children?: ReactNode;
};

// A titled block; `empty` is shown when it has no children.
export function Section({ title, count, action, empty, children }: Props) {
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
      {!hasContent && empty ? <Text style={styles.empty}>{empty}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  },
  title: {
    flexShrink: 1,
    fontSize: 16,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  count: {
    fontWeight: "400",
    color: colors.onSurfaceVariant,
  },
  empty: {
    paddingVertical: 12,
    fontSize: 12,
    textAlign: "center",
    color: colors.onSurfaceVariant,
  },
});
