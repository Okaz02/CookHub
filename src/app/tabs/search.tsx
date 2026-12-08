import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import {
  countActiveSetupFilters,
  EMPTY_SEARCH_FILTERS,
  filtersFromSearchUrlParams,
  filtersFromSetup,
  hasSameSetup,
  type SearchFilters,
  type SearchUrlParams,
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
  const params = useLocalSearchParams<SearchUrlParams & { filters?: string }>();
  return <SearchScreen key={JSON.stringify(params)} initial={filtersFromSearchUrlParams(params)} openFilters={params.filters === "1"} />;
}

function SearchScreen({ initial, openFilters }: { initial: SearchFilters; openFilters: boolean }) {
  const { token } = useAuth();
  const [filters, setFilters] = useState(initial);
  const [showFilters, setShowFilters] = useState(openFilters || countActiveSetupFilters(initial) > 0);
  const search = useRecipeSearch(filters, token);

  const fetchKitchens = useMemo(() => (token ? () => fetchMyKitchens(token).then((apiResponse) => apiResponse.data) : null), [token]);
  const { data: kitchens } = useFocusedRequest(fetchKitchens);
  const activeKitchen = kitchens?.find((kitchen) => hasSameSetup(filtersFromSetup(kitchen), filters)) ?? null;

  function update(patch: Partial<SearchFilters>) {
    setFilters((prev) => ({ ...prev, ...patch }));
  }

  function clearFilters() {
    setFilters((prev) => ({ ...EMPTY_SEARCH_FILTERS, searchText: prev.searchText }));
  }

  function selectKitchen(kitchen: Kitchen) {
    setFilters((prev) => (kitchen.id === activeKitchen?.id ? { ...EMPTY_SEARCH_FILTERS, searchText: prev.searchText } : filtersFromSetup(kitchen, prev.searchText)));
    setShowFilters(true);
  }

  return (
    <View style={styles.screen}>
      <SearchBar
        searchText={filters.searchText}
        onChangeSearchText={(q) => update({ searchText: q })}
        kitchens={token ? kitchens : null}
        activeKitchenId={activeKitchen?.id ?? null}
        onSelectKitchen={selectKitchen}
        activeFilterCount={countActiveSetupFilters(filters)}
        isFilterPanelOpen={showFilters}
        onPressFilters={() => setShowFilters((visible) => !visible)}
        autoFocus={!search.isSearchActive}
      />

      <ScrollView style={styles.results} contentContainerStyle={styles.resultList} keyboardShouldPersistTaps="handled">
        {showFilters ? (
          <SearchFilterPanel filters={filters} onChangeFilters={update} onClear={clearFilters} kitchenName={activeKitchen?.name} />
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
