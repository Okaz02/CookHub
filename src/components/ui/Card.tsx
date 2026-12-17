import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { colors, radii } from "../../theme";
import { RoundedFrame } from "./CornerAvoidingView";

type Props = {
  children: ReactNode;
};

export function Card({ children }: Props) {
  return (
    <RoundedFrame radius={radii.box} padding={12} style={styles.card}>
      {children}
    </RoundedFrame>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceContainerLow,
  },
});
