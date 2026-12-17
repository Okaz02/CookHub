import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, iconSize, pressedStyles, textStyles, radii, spacing } from "../../theme";

type Props = {
  title: string;
  // A short line above the title saying what the row is, e.g. how a linked recipe relates.
  overline?: string;
  meta?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  children?: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

// One row; `children` go between the title and the meta line. With onPress the row's content is one button,
// and `trailing` (often its own buttons) sits beside that button rather than inside it.
export function ListRow({ title, overline, meta, leading, trailing, children, onPress, style }: Props) {
  const content = (
    <>
      {leading}
      <View style={styles.body}>
        {overline ? <Text style={styles.meta}>{overline}</Text> : null}
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {children}
        {meta ? (
          <Text style={styles.meta} numberOfLines={2}>
            {meta}
          </Text>
        ) : null}
      </View>
      {trailing === undefined && onPress ? <MaterialIcons name="chevron-right" size={iconSize.md} color={colors.outline} /> : null}
    </>
  );
  return (
    <View style={[styles.row, trailing === undefined ? null : styles.withTrailing, style]}>
      {onPress ? (
        <Pressable style={({ pressed }) => [styles.content, pressed && pressedStyles.highlight]} onPress={onPress} accessibilityRole="button">
          {content}
        </Pressable>
      ) : (
        <View style={styles.content}>{content}</View>
      )}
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
  title: textStyles.itemTitle,
  meta: textStyles.meta,
});
