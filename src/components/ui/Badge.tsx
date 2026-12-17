import { StyleSheet, Text, View } from "react-native";
import { colors, textStyles } from "../../theme";

export type BadgeTone = "muted" | "soft" | "outlined" | "danger";

// A small label that is never pressed: a status, a kind.
export function Badge({ label, tone = "muted" }: { label: string; tone?: BadgeTone }) {
  return (
    <View style={[styles.badge, styles[tone]]}>
      <Text style={styles.badgeLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "transparent",
  },
  badgeLabel: {
    ...textStyles.meta,
    color: colors.onSurface,
  },
  muted: {
    backgroundColor: colors.surfaceContainerHigh,
  },
  soft: {
    backgroundColor: colors.secondaryContainer,
  },
  outlined: {
    backgroundColor: colors.surfaceContainerHigh,
    borderColor: colors.outline,
  },
  danger: {
    backgroundColor: colors.errorContainer,
  },
});
