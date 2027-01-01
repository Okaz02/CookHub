import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { colors, spacing } from "../../theme";
import { Text } from "./Text";

type Props = {
  title: string;
  count?: number;
  children?: ReactNode;
};

export function Section({ title, count, children }: Props) {
  return (
    <View style={[styles.section, children === undefined && styles.headingRow]}>
      <Text preset="heading">
        {title}
        {count === undefined ? "" : <Text style={styles.count}> {count}</Text>}
      </Text>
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
  count: {
    color: colors.outline,
  },
});
