import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { colors, spacing } from "@/theme";
import { InfoButton } from "./InfoButton";
import { Text } from "./Text";

type Props = {
  title: string;
  count?: number;
  info?: ReactNode;
  children?: ReactNode;
};

export function Section({ title, count, info, children }: Props) {
  return (
    <View style={[styles.section, children === undefined && styles.headingRow]}>
      <View style={styles.heading}>
        <Text preset="heading" style={styles.title}>
          {title}
          {count === undefined ? "" : <Text style={styles.count}> {count}</Text>}
        </Text>
        {info ? <InfoButton about={title}>{info}</InfoButton> : null}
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
  heading: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  title: {
    flexShrink: 1,
  },
  count: {
    color: colors.outline,
  },
});
