import type { ReactNode } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack } from "expo-router/stack";
import { colors } from "../../theme";
import { apiErrorMessage } from "../../lib/api";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";

type Props<T> = {
  title: string;
  fetcher: (() => Promise<T>) | null;
  children: (data: T) => ReactNode;
};

// A titled screen that loads one list, for the pages opened from a profile's numbers.
export function ListScreen<T>({ title, fetcher, children }: Props<T>) {
  const { data, error, isLoading } = useFocusedRequest(fetcher);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title }} />
      {isLoading && !data ? <ActivityIndicator color={colors.roastedBean} /> : null}
      {error ? <Text style={styles.error}>{apiErrorMessage(error, { default: "読み込みに失敗しました。" })}</Text> : null}
      {data ? <View>{children(data)}</View> : null}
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
