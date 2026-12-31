import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, radii, spacing } from "../../theme";
import { Text } from "./Text";

export type BadgeVariant = "muted" | "soft" | "outlined" | "destructive" | "inverse";

export function Badge({ label, variant = "muted", style }: { label: string; variant?: BadgeVariant; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.badge, styles[variant], style]}>
      <Text preset="meta" style={[styles.badgeLabel, variant === "inverse" && styles.inverseLabel]}>{label}</Text>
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
  inverse: {
    borderColor: colors.linenCream,
  },
  inverseLabel: {
    color: colors.linenCream,
  },
});
