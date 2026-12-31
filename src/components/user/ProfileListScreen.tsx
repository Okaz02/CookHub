import type { ReactNode } from "react";
import { ActivityIndicator } from "react-native";
import { Stack } from "expo-router/stack";
import { colors } from "../../theme";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { Screen } from "../ui/Screen";

type Props<T> = {
  title: string;
  fetchList: () => Promise<T>;
  children: (loadedList: T) => ReactNode;
};

export function ProfileListScreen<T>({ title, fetchList, children }: Props<T>) {
  const { data: loadedList, isLoading } = useFocusedRequest(fetchList, "読み込めませんでした。");
  return (
    <Screen preset="scroll">
      <Stack.Screen options={{ title }} />
      {isLoading && <ActivityIndicator color={colors.roastedBean} />}
      {loadedList !== null && children(loadedList)}
    </Screen>
  );
}
