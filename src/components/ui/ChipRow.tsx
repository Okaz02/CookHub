import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { spacing } from "../../theme";

type Props = {
  children: ReactNode;
  layout?: "wrap" | "scroll";
};

export function ChipRow({ children, layout = "wrap" }: Props) {
  if (layout === "scroll") {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollRow}>
        {children}
      </ScrollView>
    );
  }
  return <View style={styles.wrapRow}>{children}</View>;
}

const styles = StyleSheet.create({
  wrapRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  scrollRow: {
    gap: spacing.sm,
  },
});
