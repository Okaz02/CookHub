import { StyleSheet, Text, View } from "react-native";
import { colors, textStyles, radii, spacing } from "../../theme";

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
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radii.pill,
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
