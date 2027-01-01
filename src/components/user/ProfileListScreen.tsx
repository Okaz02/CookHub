import { useCallback, type ReactElement } from "react";
import { ActivityIndicator } from "react-native";
import { Stack } from "expo-router/stack";
import { colors } from "../../theme";
import type { ListParts, ListRange, ListRow } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { usePagedRequest } from "../../hooks/usePagedRequest";
import { useUsernameParam } from "../../hooks/useUsernameParam";
import { Screen } from "../ui/Screen";

type Props<T extends ListRow> = {
  titleFor: (username: string) => string;
  fetchList: (username: string, range: ListRange<"rows">, accessToken: string | null) => Promise<{ rows: T[] } & ListParts<"rows">>;
  renderRow: (row: T) => ReactElement;
  emptyState: ReactElement;
};

export function ProfileListScreen<T extends ListRow>({ titleFor, fetchList, renderRow, emptyState }: Props<T>) {
  const username = useUsernameParam();
  const { accessToken } = useAuth();
  const fetchShownList = useCallback((range: ListRange<"rows">) => fetchList(username, range, accessToken), [fetchList, username, accessToken]);
  const { data: loadedList, isLoading, nextPartOf } = usePagedRequest(fetchShownList, "読み込めませんでした。");
  return (
    <>
      <Stack.Screen options={{ title: titleFor(username) }} />
      <Screen preset="list" rows={loadedList?.rows.map(renderRow) ?? []} nextPart={nextPartOf("rows")}>
        {isLoading && <ActivityIndicator color={colors.roastedBean} />}
        {loadedList?.rows.length === 0 && emptyState}
      </Screen>
    </>
  );
}
