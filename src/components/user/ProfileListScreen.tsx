import type { ReactElement } from "react";
import { ActivityIndicator } from "react-native";
import { Stack } from "expo-router/stack";
import { colors } from "../../theme";
import type { ListParts, ListRange, ListRow } from "../../lib/api";
import { usePagedRequest } from "../../hooks/usePagedRequest";
import { Screen } from "../ui/Screen";

type Props<T extends ListRow> = {
  title: string;
  fetchList: (range: ListRange<"rows">) => Promise<{ rows: T[] } & ListParts<"rows">>;
  renderRow: (row: T) => ReactElement;
  emptyState: ReactElement;
};

export function ProfileListScreen<T extends ListRow>({ title, fetchList, renderRow, emptyState }: Props<T>) {
  const { data: loadedList, isLoading, nextPartOf } = usePagedRequest(fetchList, "読み込めませんでした。");
  return (
    <>
      <Stack.Screen options={{ title }} />
      <Screen preset="list" rows={loadedList?.rows.map(renderRow) ?? []} nextPart={nextPartOf("rows")}>
        {isLoading && <ActivityIndicator color={colors.roastedBean} />}
        {loadedList?.rows.length === 0 && emptyState}
      </Screen>
    </>
  );
}
