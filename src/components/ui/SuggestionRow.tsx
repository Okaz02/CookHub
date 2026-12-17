import type { ReactNode } from "react";
import { ScrollView, StyleSheet } from "react-native";

export function SuggestionRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.row}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 4,
  },
});
