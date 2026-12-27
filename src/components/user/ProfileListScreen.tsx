import type { ReactNode } from "react";
import { ActivityIndicator, ScrollView, StyleSheet } from "react-native";
import { Stack } from "expo-router/stack";
import { colors, spacing } from "../../theme";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";

type Props<T> = {
  title: string;
  fetchList: () => Promise<T>;
  children: (loadedList: T) => ReactNode;
};

export function ProfileListScreen<T>({ title, fetchList, children }: Props<T>) {
  const { data: loadedList, isLoading } = useFocusedRequest(fetchList, "読み込めませんでした。");
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title }} />
      {isLoading && loadedList === null && <ActivityIndicator color={colors.roastedBean} />}
      {loadedList !== null && children(loadedList)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    padding: spacing.xl,
  },
});
