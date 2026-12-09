import type { ReactNode } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack } from "expo-router/stack";
import { colors } from "../../theme";
import { apiErrorMessage } from "../../lib/api";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";

type Props<T> = {
  title: string;
  fetchList: (() => Promise<T>) | null;
  children: (loadedList: T) => ReactNode;
};

// A titled screen that loads one list, for the pages opened from a profile's numbers.
export function ProfileListScreen<T>({ title, fetchList, children }: Props<T>) {
  const { data: loadedList, error: loadError, isLoading } = useFocusedRequest(fetchList);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title }} />
      {isLoading && !loadedList ? <ActivityIndicator color={colors.roastedBean} /> : null}
      {loadError ? <Text style={styles.error}>{apiErrorMessage(loadError, { default: "読み込みに失敗しました。" })}</Text> : null}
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
    gap: 16,
    padding: 20,
  },
  error: {
    color: colors.error,
    textAlign: "center",
  },
});
