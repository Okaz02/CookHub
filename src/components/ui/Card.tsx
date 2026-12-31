import { useRef, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewInstance, type ViewStyle } from "react-native";
import { colors, pressedStyles, radii, spacing } from "../../theme";
import { RoundedFrameContext } from "./CornerAvoidingView";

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
  const frameRef = useRef<ViewInstance>(null);
  const [frameSize, setFrameSize] = useState({ width: 0, height: 0 });
  const content = <RoundedFrameContext.Provider value={{ frameRef, frameSize }}>{children}</RoundedFrameContext.Provider>;
  if (!onPress) {
    return (
      <View ref={frameRef} style={[styles.frame, styles[variant], style]} onLayout={(layoutEvent) => setFrameSize(layoutEvent.nativeEvent.layout)}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      style={[styles.pressableFrame, isSelected && styles.selected, style]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={isSelected === undefined ? undefined : { selected: isSelected }}
    >
      {({ hovered, pressed }) => (
        <View
          ref={frameRef}
          style={[styles.frame, styles[variant], styles.fill, (hovered || pressed) && PRESSED_STYLE_BY_VARIANT[variant]]}
          onLayout={(layoutEvent) => setFrameSize(layoutEvent.nativeEvent.layout)}
        >
          {content}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: {
    padding: spacing.md,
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
