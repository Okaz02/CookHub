import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { colors } from "../../theme";
import { RoundedFrame } from "./CornerAvoidingView";

type Props = {
  children: ReactNode;
};

export function Card({ children }: Props) {
  return (
    <RoundedFrame radius={32} padding={12} style={styles.card}>
      {children}
    </RoundedFrame>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceContainerLow,
  },
});
