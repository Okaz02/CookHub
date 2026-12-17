import type { ReactNode } from "react";
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { colors, pressedStyles, radii, spacing } from "../../theme";
import { RoundedFrame } from "./CornerAvoidingView";

type Props = {
  children: ReactNode;
  variant?: "default" | "inverse";
  onPress?: () => void;
  isSelected?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Card({ children, variant = "default", onPress, isSelected, style }: Props) {
  if (!onPress) {
    return (
      <RoundedFrame radius={radii.box} padding={spacing.md} style={[styles[variant], style]}>
        {children}
      </RoundedFrame>
    );
  }
  return (
    <Pressable
      style={[styles.pressableFrame, isSelected && styles.selected, style]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={isSelected === undefined ? undefined : { selected: isSelected }}
    >
      {({ pressed }) => (
        <RoundedFrame
          radius={radii.box}
          padding={spacing.md}
          style={[styles[variant], styles.fill, pressed && (variant === "inverse" ? pressedStyles.dim : pressedStyles.highlight)]}
        >
          {children}
        </RoundedFrame>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
