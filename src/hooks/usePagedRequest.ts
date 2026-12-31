import { useMemo, useState } from "react";
import { toast } from "sonner-native";
import { errorReason, type ListName, type ListParts, type ListRange, type ListRow } from "../lib/api";
import { useFocusedRequest } from "./useFocusedRequest";

const LIST_PART_SIZE = 30;
const MAX_LIST_LIMIT = 1000;

export type NextPart = { isLoading: boolean; load: () => void };

const rowKey = (row: ListRow) => {
  if ("id" in row) return row.id;
  return "sha" in row ? row.sha : row.user_id;
};

const pagedListNames = <T extends ListParts>(data: T) => Object.keys(data.has_more) as ListName<T>[];

const rowsOf = <T extends ListParts>(data: T, list: ListName<T>) => data[list] as ListRow[];

function rangeOfShownRows<T extends ListParts>(shownData: T | null): ListRange {
  if (!shownData) return {};
  const longestLength = Math.max(LIST_PART_SIZE, ...pagedListNames(shownData).map((list) => rowsOf(shownData, list).length));
  return { limit: Math.min(longestLength, MAX_LIST_LIMIT) };
}

function joinPart<T extends ListParts>(part: T, shownData: T | null, offset = 0): T {
  if (!shownData) return part;
  const joinedData = { ...shownData, ...part, has_more: { ...shownData.has_more, ...part.has_more }, totals: { ...shownData.totals, ...part.totals } };
  for (const list of pagedListNames(part)) {
    const [partRows, shownRows] = [rowsOf(part, list), rowsOf(shownData, list)];
    // Rows that were read while this part was on its way stay after it.
    const laterRows = part.has_more[list] ? shownRows.slice(offset + partRows.length) : [];
    const joinedRows = [...shownRows.slice(0, offset), ...partRows, ...laterRows];
    // A row added at the top in the meantime moves one that is already shown into this part.
    joinedData[list] = [...new Map(joinedRows.map((row) => [rowKey(row), row])).values()] as T[ListName<T>];
    if (laterRows.length > 0) joinedData.has_more[list] = shownData.has_more[list] ?? false;
  }
  return joinedData;
}

export function useNextParts<T extends ListParts>(
  shownData: T | null,
  fetchLists: ((range: ListRange) => Promise<T>) | null,
  updateShownData: (update: (shownData: T) => T) => void
) {
  const [loadingLists, setLoadingLists] = useState<ListName<T>[]>([]);

  async function loadNextPart(list: ListName<T>) {
    if (!shownData || !fetchLists || loadingLists.includes(list)) return;
    const offset = rowsOf(shownData, list).length;
    setLoadingLists((previousLists) => [...previousLists, list]);
    try {
      const nextPart = await fetchLists({ list, offset });
      updateShownData((latestData) => joinPart(nextPart, latestData, offset));
    } catch (error) {
      toast.error("続きを読み込めませんでした。", { description: errorReason(error) });
    } finally {
      setLoadingLists((previousLists) => previousLists.filter((loadingList) => loadingList !== list));
    }
  }

  return (list: ListName<T>): NextPart | null =>
    shownData?.has_more[list] ? { isLoading: loadingLists.includes(list), load: () => loadNextPart(list) } : null;
}

export function usePagedRequest<T extends ListParts>(fetchLists: ((range: ListRange) => Promise<T>) | null, failureMessage: string) {
  const fetchShownRows = useMemo(() => fetchLists && ((shownData: T | null) => fetchLists(rangeOfShownRows(shownData))), [fetchLists]);
  const { data, setData, ...focusedRequest } = useFocusedRequest(fetchShownRows, failureMessage, joinPart);
  const nextPartOf = useNextParts(data, fetchLists, (update) => setData((latestData) => latestData && update(latestData)));
  return { ...focusedRequest, data, setData, nextPartOf };
}
