import type { ReactNode } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { Stack } from "expo-router/stack";
import { colors, spacing } from "../../theme";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";

type Props<T> = {
  title: string;
  fetchList: (() => Promise<T>) | null;
  children: (loadedList: T) => ReactNode;
};

// A titled screen that loads one list, for the pages opened from a profile's numbers.
export function ProfileListScreen<T>({ title, fetchList, children }: Props<T>) {
  const { data: loadedList, isLoading } = useFocusedRequest(fetchList, "読み込めませんでした。");
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title }} />
      {isLoading && !loadedList ? <ActivityIndicator color={colors.roastedBean} /> : null}
      {loadedList ? <View>{children(loadedList)}</View> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
});
