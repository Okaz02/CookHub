import { StyleSheet, View } from "react-native";
import { colors, radii, spacing } from "../../theme";
import { Text } from "./Text";

export type BadgeVariant = "muted" | "soft" | "outlined" | "destructive";

export function Badge({ label, variant = "muted" }: { label: string; variant?: BadgeVariant }) {
  return (
    <View style={[styles.badge, styles[variant]]}>
      <Text preset="meta" style={styles.badgeLabel}>{label}</Text>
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
  destructive: {
    backgroundColor: colors.errorContainer,
  },
});
