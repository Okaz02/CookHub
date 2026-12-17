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
  const searchUrlParams = useLocalSearchParams<SearchUrlParams & { filters?: string }>();
  return <SearchScreen key={JSON.stringify(searchUrlParams)} initialFilters={filtersFromSearchUrlParams(searchUrlParams)} shouldOpenFilters={searchUrlParams.filters === "1"} />;
}

function SearchScreen({ initialFilters, shouldOpenFilters }: { initialFilters: SearchFilters; shouldOpenFilters: boolean }) {
  const { accessToken } = useAuth();
  const [filters, setFilters] = useState(initialFilters);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(shouldOpenFilters || countActiveSetupFilters(initialFilters) > 0);
  const recipeSearch = useRecipeSearch(filters, accessToken);

  const fetchKitchens = useMemo(() => (accessToken ? () => fetchMyKitchens(accessToken).then((apiResponse) => apiResponse.data) : null), [accessToken]);
  const { data: kitchens } = useFocusedRequest(fetchKitchens, "マイキッチンを読み込めませんでした。");
  const activeKitchen = kitchens?.find((kitchen) => hasSameSetup(filtersFromSetup(kitchen), filters)) ?? null;

  function updateFilters(filterChanges: Partial<SearchFilters>) {
    setFilters((previousFilters) => ({ ...previousFilters, ...filterChanges }));
  }

  function clearFilters() {
    setFilters((previousFilters) => ({ ...EMPTY_SEARCH_FILTERS, searchText: previousFilters.searchText }));
  }

  function selectKitchen(kitchen: Kitchen) {
    setFilters((previousFilters) => (kitchen.id === activeKitchen?.id ? { ...EMPTY_SEARCH_FILTERS, searchText: previousFilters.searchText } : filtersFromSetup(kitchen, previousFilters.searchText)));
    setIsFilterPanelOpen(true);
  }

  return (
    <View style={styles.screen}>
      <SearchBar
        searchText={filters.searchText}
        onChangeSearchText={(searchText) => updateFilters({ searchText: searchText })}
        kitchens={accessToken ? kitchens : null}
        activeKitchenId={activeKitchen?.id ?? null}
        onSelectKitchen={selectKitchen}
        activeFilterCount={countActiveSetupFilters(filters)}
        isFilterPanelOpen={isFilterPanelOpen}
        onPressFilters={() => setIsFilterPanelOpen((wasOpen) => !wasOpen)}
        autoFocus={!recipeSearch.isSearchActive}
      />

      <ScrollView style={styles.results} contentContainerStyle={styles.resultList} keyboardShouldPersistTaps="handled">
        {isFilterPanelOpen ? (
          <SearchFilterPanel filters={filters} onChangeFilters={updateFilters} onClear={clearFilters} kitchenName={activeKitchen?.name} />
        ) : null}
        <SearchResults {...recipeSearch} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: 16,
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
