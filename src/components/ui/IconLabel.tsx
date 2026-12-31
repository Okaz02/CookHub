import { StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, iconSize, spacing } from "../../theme";
import { Text } from "./Text";
import type { IconName } from "./icons";

type IconLabelVariant = "accent" | "quiet" | "inverse" | "favorite";

type Props = {
  icon: IconName;
  label: string;
  variant?: IconLabelVariant;
  layout?: "inline" | "stacked";
  numberOfLines?: number;
  accessibilityLabel?: string;
};

const ICON_COLOR_BY_VARIANT: Record<IconLabelVariant, string> = {
  accent: colors.mutedForest,
  quiet: colors.outline,
  inverse: colors.linenCream,
  favorite: colors.error,
};

export function IconLabel({ icon, label, variant = "accent", layout = "inline", numberOfLines, accessibilityLabel }: Props) {
  return (
    <View style={styles[layout]} accessibilityLabel={accessibilityLabel}>
      <MaterialIcons name={icon} size={iconSize.sm} color={ICON_COLOR_BY_VARIANT[variant]} />
      <Text preset="meta" style={[styles.label, variant === "inverse" && styles.inverseLabel]} numberOfLines={numberOfLines}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  inline: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  stacked: {
    alignItems: "center",
    gap: spacing.xxs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  label: {
    flexShrink: 1,
  },
  inverseLabel: {
    color: colors.linenCream,
  },
});
