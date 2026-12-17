import type { ReactNode } from "react";
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { colors, pressedStyles, radii, spacing } from "../../theme";
import { RoundedFrame } from "./CornerAvoidingView";

type Props = {
  children: ReactNode;
  onPress?: () => void;
  isSelected?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Card({ children, onPress, isSelected, style }: Props) {
  if (!onPress) {
    return (
      <RoundedFrame radius={radii.box} padding={spacing.md} style={[styles.card, style]}>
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
        <RoundedFrame radius={radii.box} padding={spacing.md} style={[styles.card, pressed && pressedStyles.highlight]}>
          {children}
        </RoundedFrame>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceContainerLow,
  },
  pressableFrame: {
    borderRadius: radii.box,
  },
  selected: {
    outlineWidth: 2,
    outlineColor: colors.roastedBean,
  },
});
