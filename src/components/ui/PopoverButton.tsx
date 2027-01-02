import { useRef, useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewInstance, type ViewStyle } from "react-native";
import { colors, pressedStyles, radii, shadows, spacing } from "@/theme";

type Props = {
  label: string;
  button: ReactNode;
  buttonStyle?: StyleProp<ViewStyle>;
  hitSlop?: number;
  width: number;
  children: (close: () => void) => ReactNode;
};

type ButtonFrame = { left: number; top: number; width: number; height: number };

// Opens a small panel right under the button, or above it where the window ends.
export function PopoverButton({ label, button, buttonStyle, hitSlop, width, children }: Props) {
  const buttonRef = useRef<ViewInstance>(null);
  const [buttonFrame, setButtonFrame] = useState<ButtonFrame | null>(null);
  const window = useWindowDimensions();
  const close = () => setButtonFrame(null);

  function open() {
    buttonRef.current?.measureInWindow((left, top, buttonWidth, height) => setButtonFrame({ left, top, width: buttonWidth, height }));
  }

  function panelPlace({ left, top, width: buttonWidth, height }: ButtonFrame): ViewStyle {
    const panelWidth = Math.min(width, window.width - spacing.sm * 2);
    const centeredLeft = left + buttonWidth / 2 - panelWidth / 2;
    const isInUpperHalf = top + height / 2 < window.height / 2;
    return {
      width: panelWidth,
      left: Math.max(spacing.sm, Math.min(centeredLeft, window.width - panelWidth - spacing.sm)),
      ...(isInUpperHalf ? { top: top + height + spacing.xs } : { bottom: window.height - top + spacing.xs }),
    };
  }

  return (
    <>
      <Pressable
        ref={buttonRef}
        style={({ hovered, pressed }) => [buttonStyle, (hovered || pressed) && pressedStyles.dim]}
        onPress={open}
        hitSlop={hitSlop}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: buttonFrame !== null }}
      >
        {button}
      </Pressable>
      <Modal visible={buttonFrame !== null} transparent animationType="fade" onRequestClose={close}>
        {buttonFrame && (
          <View style={styles.overlay}>
            {/* The backdrop lies behind the panel, so taps on the panel never reach it. */}
            <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="閉じる" />
            <View style={[styles.panel, panelPlace(buttonFrame)]}>{children(close)}</View>
          </View>
        )}
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.menuScrim,
  },
  panel: {
    position: "absolute",
    borderRadius: radii.inner,
    borderCurve: "continuous",
    backgroundColor: colors.surfaceContainerLowest,
    boxShadow: shadows.raised,
  },
});
