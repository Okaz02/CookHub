import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, textStyles, spacing } from "../../theme";
import type { IconName } from "./icons";

type Props = {
  icon: IconName;
  label: string;
  iconColor?: string;
  labelStyle?: StyleProp<TextStyle>;
  isStacked?: boolean;
  numberOfLines?: number;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

export function IconLabel({
  icon,
  label,
  iconColor = colors.mutedForest,
  labelStyle,
  isStacked = false,
  numberOfLines,
  onPress,
  disabled = false,
  accessibilityLabel,
}: Props) {
  const iconAndLabel = (
    <>
      <MaterialIcons name={icon} size={18} color={iconColor} />
      <Text style={[styles.label, labelStyle]} numberOfLines={numberOfLines}>
        {label}
      </Text>
    </>
  );
  const containerStyle = isStacked ? styles.stacked : styles.inline;
  if (onPress) {
    return (
      <Pressable style={containerStyle} onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
        {iconAndLabel}
      </Pressable>
    );
  }
  return (
    <View style={containerStyle} accessibilityLabel={accessibilityLabel}>
      {iconAndLabel}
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
    ...textStyles.meta,
    flexShrink: 1,
  },
});
