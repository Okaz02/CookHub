import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, pressedStyles, radii, spacing } from "../../theme";

type Props = {
  children: ReactNode;
  variant?: "default" | "inverse";
  onPress?: () => void;
  isSelected?: boolean;
  style?: StyleProp<ViewStyle>;
};

const PRESSED_STYLE_BY_VARIANT = {
  default: pressedStyles.highlight,
  inverse: pressedStyles.dim,
};

export function Card({ children, variant = "default", onPress, isSelected, style }: Props) {
  if (!onPress) {
    return <View style={[styles.frame, styles[variant], style]}>{children}</View>;
  }
  return (
    <Pressable
      style={[styles.pressableFrame, isSelected && styles.selected, style]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={isSelected === undefined ? undefined : { selected: isSelected }}
    >
      {({ hovered, pressed }) => (
        <View style={[styles.frame, styles[variant], styles.fill, (hovered || pressed) && PRESSED_STYLE_BY_VARIANT[variant]]}>
          {children}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: {
    padding: spacing.lg,
    borderRadius: radii.box,
    borderCurve: "continuous",
  },
  default: {
    backgroundColor: colors.surfaceContainerLow,
  },
  inverse: {
    backgroundColor: colors.roastedBean,
  },
  fill: {
    flexGrow: 1,
  },
  pressableFrame: {
    borderRadius: radii.box,
    borderCurve: "continuous",
  },
  selected: {
    outlineWidth: 2,
    outlineColor: colors.roastedBean,
  },
});
