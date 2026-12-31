import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, iconSize, pressedStyles, radii, spacing } from "../../theme";

type Props = {
  children: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
};

// `trailing` often holds buttons of its own, so it sits beside the row's button rather than inside it.
export function ListRow({ children, leading, trailing, onPress }: Props) {
  const hasTrailing = trailing !== undefined;
  return (
    <View style={[styles.row, hasTrailing && styles.withTrailing]}>
      <Pressable style={({ hovered, pressed }) => [styles.content, (hovered || pressed) && pressedStyles.highlight]} onPress={onPress} disabled={!onPress} accessibilityRole={onPress && "button"}>
        {leading}
        <View style={styles.body}>{children}</View>
        {onPress && !hasTrailing && <MaterialIcons name="chevron-right" size={iconSize.md} color={colors.outline} />}
      </Pressable>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
    borderRadius: radii.box,
    borderCurve: "continuous",
    backgroundColor: colors.surfaceContainerLow,
  },
  // The content's own padding spaces it from the trailing buttons; this keeps the same space on their right.
  withTrailing: {
    paddingRight: spacing.md,
  },
  content: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
  },
});
