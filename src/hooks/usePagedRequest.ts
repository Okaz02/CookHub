import { useMemo, useState } from "react";
import { toast } from "sonner-native";
import { errorReason, type ListParts, type ListRange, type ListRow } from "../lib/api";
import { useFocusedRequest } from "./useFocusedRequest";

const LIST_PART_SIZE = 30;
const MAX_LIST_LIMIT = 1000;

export type NextPart = { isLoading: boolean; load: () => void };

const rowKey = (row: ListRow) => {
  if ("id" in row) return row.id;
  return "sha" in row ? row.sha : row.user_id;
};

const pagedListNames = <ListName extends string>(parts: ListParts<ListName>) => Object.keys(parts.has_more) as ListName[];

function rangeOfShownRows<ListName extends string>(shownParts: ListParts<ListName> | null): ListRange<ListName> {
  if (!shownParts) return {};
  const longestLength = Math.max(LIST_PART_SIZE, ...pagedListNames(shownParts).map((list) => shownParts[list].length));
  return { limit: Math.min(longestLength, MAX_LIST_LIMIT) };
}

function joinPart<ListName extends string, Parts extends ListParts<ListName>>(part: Parts, shownParts: Parts | null, offset = 0): Parts {
  if (!shownParts) return part;
  const joinedParts = { ...shownParts, ...(offset === 0 && part), has_more: { ...shownParts.has_more, ...part.has_more }, totals: { ...shownParts.totals, ...part.totals } };
  for (const list of pagedListNames<ListName>(part)) {
    const [partRows, shownRows] = [part[list], shownParts[list]];
    // Rows that were read while this part was on its way stay after it.
    const laterRows = part.has_more[list] ? shownRows.slice(offset + partRows.length) : [];
    const joinedRows = [...shownRows.slice(0, offset), ...partRows, ...laterRows];
    // A row added at the top in the meantime moves one that is already shown into this part.
    joinedParts[list] = [...new Map(joinedRows.map((row) => [rowKey(row), row])).values()] as Parts[ListName];
    if (laterRows.length > 0) joinedParts.has_more[list] = shownParts.has_more[list] ?? false;
  }
  return joinedParts;
}

export function useNextParts<ListName extends string, Parts extends ListParts<ListName>>(
  shownParts: Parts | null,
  fetchLists: ((range: ListRange<ListName>) => Promise<Parts>) | null,
  updateShownParts: (update: (shownParts: Parts) => Parts) => void
) {
  const [loadingLists, setLoadingLists] = useState<ListName[]>([]);

  async function loadNextPart(list: ListName) {
    if (!shownParts || !fetchLists || loadingLists.includes(list)) return;
    const offset = shownParts[list].length;
    setLoadingLists((previousLists) => [...previousLists, list]);
    try {
      const nextPart = await fetchLists({ list, offset });
      updateShownParts((latestParts) => joinPart(nextPart, latestParts, offset));
    } catch (error) {
      toast.error("続きを読み込めませんでした。", { description: errorReason(error) });
    } finally {
      setLoadingLists((previousLists) => previousLists.filter((loadingList) => loadingList !== list));
    }
  }

  return (list: ListName): NextPart | null =>
    shownParts?.has_more[list] ? { isLoading: loadingLists.includes(list), load: () => loadNextPart(list) } : null;
}

export function usePagedRequest<ListName extends string, Parts extends ListParts<ListName>>(
  fetchLists: ((range: ListRange<ListName>) => Promise<Parts>) | null,
  failureMessage: string
) {
  const fetchShownRows = useMemo(() => fetchLists && ((shownParts: Parts | null) => fetchLists(rangeOfShownRows<ListName>(shownParts))), [fetchLists]);
  const { data, setData, ...focusedRequest } = useFocusedRequest(fetchShownRows, failureMessage, joinPart);
  const nextPartOf = useNextParts(data, fetchLists, (update) => setData((latestParts) => latestParts && update(latestParts)));
  return { ...focusedRequest, data, setData, nextPartOf };
}
