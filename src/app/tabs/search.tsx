import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import {
  countFilters,
  EMPTY_FILTERS,
  filtersFromParams,
  filtersFromSetup,
  hasSameSetup,
  type SearchFilters,
  type SearchParams,
} from "../../lib/api-recipe";
import { fetchMyKitchens, type Kitchen } from "../../lib/api-user";
import { useAuth } from "../../context/AuthContext";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { useRecipeSearch } from "../../hooks/useRecipeSearch";
import { SearchBar } from "../../components/search/SearchBar";
import { SearchFilterPanel } from "../../components/search/SearchFilterPanel";
import { SearchResults } from "../../components/search/SearchResults";
import { colors } from "../../theme";

export default function Search() {
  const params = useLocalSearchParams<SearchParams & { filters?: string }>();
  return <SearchScreen key={JSON.stringify(params)} initial={filtersFromParams(params)} openFilters={params.filters === "1"} />;
}

function SearchScreen({ initial, openFilters }: { initial: SearchFilters; openFilters: boolean }) {
  const { token } = useAuth();
  const [filters, setFilters] = useState(initial);
  const [showFilters, setShowFilters] = useState(openFilters || countFilters(initial) > 0);
  const search = useRecipeSearch(filters, token);

  const fetchKitchens = useMemo(() => (token ? () => fetchMyKitchens(token).then((res) => res.data) : null), [token]);
  const { data: kitchens } = useFocusedRequest(fetchKitchens);
  const activeKitchen = kitchens?.find((kitchen) => hasSameSetup(filtersFromSetup(kitchen), filters)) ?? null;

  function update(patch: Partial<SearchFilters>) {
    setFilters((prev) => ({ ...prev, ...patch }));
  }

  function clearFilters() {
    setFilters((prev) => ({ ...EMPTY_FILTERS, q: prev.q }));
  }

  function selectKitchen(kitchen: Kitchen) {
    setFilters((prev) => (kitchen.id === activeKitchen?.id ? { ...EMPTY_FILTERS, q: prev.q } : filtersFromSetup(kitchen, prev.q)));
    setShowFilters(true);
  }

  return (
    <View style={styles.screen}>
      <SearchBar
        query={filters.q}
        onChangeQuery={(q) => update({ q })}
        kitchens={token ? kitchens : null}
        activeKitchenId={activeKitchen?.id ?? null}
        onSelectKitchen={selectKitchen}
        filterCount={countFilters(filters)}
        filtersOpen={showFilters}
        onPressFilters={() => setShowFilters((visible) => !visible)}
        autoFocus={!search.active}
      />

      <ScrollView style={styles.results} contentContainerStyle={styles.resultList} keyboardShouldPersistTaps="handled">
        {showFilters ? (
          <SearchFilterPanel filters={filters} onChange={update} onClear={clearFilters} kitchenName={activeKitchen?.name} />
        ) : null}
        <SearchResults {...search} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: 12,
    padding: 20,
    backgroundColor: colors.surface,
  },
  results: {
    flex: 1,
  },
  resultList: {
    gap: 16,
    paddingBottom: 24,
  },
});
