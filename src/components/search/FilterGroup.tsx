import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";

type Props = {
  title: string;
  hint?: string;
  trailing?: ReactNode;
  children?: ReactNode;
};

// One condition in a filter panel: a title with a short explanation, a control on the right, and an optional body.
export function FilterGroup({ title, hint, trailing, children }: Props) {
  return (
    <View style={styles.group}>
      <View style={styles.header}>
        <View style={styles.text}>
          <Text style={styles.title}>{title}</Text>
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        </View>
        {trailing}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 10,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onSurface,
  },
  hint: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
});
