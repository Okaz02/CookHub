import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { IconName } from "./icons";
import { colors } from "../../theme";

type ChipProps = {
  label: string;
  onPress?: () => void;
  isSelected?: boolean;
  leading?: ReactNode;
  icon?: IconName;
  iconAtEnd?: boolean;
};

export function Chip({ label, onPress, isSelected = false, leading, icon, iconAtEnd = false }: ChipProps) {
  const iconNode = icon ? (
    <MaterialIcons name={icon} size={14} color={isSelected ? colors.linenCream : colors.onSurfaceVariant} />
  ) : null;
  const chipStyle = [styles.chip, leading ? styles.withLeading : null, isSelected && styles.selected];
  const content = (
    <>
      {leading}
      {iconAtEnd ? null : iconNode}
      <Text style={[styles.label, isSelected && styles.selectedLabel]} numberOfLines={1}>
        {label}
      </Text>
      {iconAtEnd ? iconNode : null}
    </>
  );
  // A chip without onPress is a label, so a card around it stays the only button.
  if (!onPress) return <View style={chipStyle}>{content}</View>;
  return (
    <Pressable style={chipStyle} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: isSelected }}>
      {content}
    </Pressable>
  );
}

export function ChipRow({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

export type BadgeTone = "muted" | "soft" | "outlined" | "danger";

export function Badge({ label, tone = "muted" }: { label: string; tone?: BadgeTone }) {
  return (
    <View style={[styles.badge, styles[tone]]}>
      <Text style={styles.badgeLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  chip: {
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  withLeading: {
    gap: 4,
    paddingLeft: 4,
  },
  selected: {
    borderColor: colors.roastedBean,
    backgroundColor: colors.roastedBean,
  },
  label: {
    flexShrink: 1,
    fontSize: 12,
    color: colors.onSurface,
  },
  selectedLabel: {
    color: colors.linenCream,
  },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "transparent",
  },
  badgeLabel: {
    fontSize: 11,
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
    backgroundColor: "#f5d5d0",
  },
});
