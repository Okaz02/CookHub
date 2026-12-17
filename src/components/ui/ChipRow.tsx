import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { spacing } from "../../theme";

type Props = {
  children: ReactNode;
  layout?: "wrap" | "scroll";
  style?: StyleProp<ViewStyle>;
};

export function ChipRow({ children, layout = "wrap", style }: Props) {
  if (layout === "scroll") {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={style}
        contentContainerStyle={styles.scrollRow}
      >
        {children}
      </ScrollView>
    );
  }
  return <View style={[styles.wrapRow, style]}>{children}</View>;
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
