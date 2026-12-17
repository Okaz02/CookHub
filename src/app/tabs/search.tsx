import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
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
import { FormScope } from "../../components/form/FormScope";
import { colors, spacing } from "../../theme";

export default function Search() {
  const searchUrlParams = useLocalSearchParams<SearchUrlParams & { filters?: string }>();
  return <SearchScreen key={JSON.stringify(searchUrlParams)} initialFilters={filtersFromSearchUrlParams(searchUrlParams)} shouldOpenFilters={searchUrlParams.filters === "1"} />;
}

function SearchScreen({ initialFilters, shouldOpenFilters }: { initialFilters: SearchFilters; shouldOpenFilters: boolean }) {
  const { accessToken } = useAuth();
  const filterForm = useForm({ defaultValues: initialFilters });
  const filters = useWatch({ control: filterForm.control }) as SearchFilters;
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(shouldOpenFilters || countActiveSetupFilters(initialFilters) > 0);
  const recipeSearch = useRecipeSearch(filters, accessToken);

  const fetchKitchens = useMemo(() => (accessToken ? () => fetchMyKitchens(accessToken).then((apiResponse) => apiResponse.data) : null), [accessToken]);
  const { data: kitchens } = useFocusedRequest(fetchKitchens, "マイキッチンを読み込めませんでした。");
  const activeKitchen = kitchens?.find((kitchen) => hasSameSetup(filtersFromSetup(kitchen), filters)) ?? null;

  function clearFilters() {
    filterForm.reset({ ...EMPTY_SEARCH_FILTERS, searchText: filters.searchText });
  }

  function selectKitchen(kitchen: Kitchen) {
    filterForm.reset(kitchen.id === activeKitchen?.id ? { ...EMPTY_SEARCH_FILTERS, searchText: filters.searchText } : filtersFromSetup(kitchen, filters.searchText));
    setIsFilterPanelOpen(true);
  }

  return (
    <View style={styles.screen}>
      <SearchBar
        searchText={filters.searchText}
        onChangeSearchText={(searchText) => filterForm.setValue("searchText", searchText)}
        kitchens={accessToken ? kitchens : null}
        activeKitchenId={activeKitchen?.id ?? null}
        onSelectKitchen={selectKitchen}
        activeFilterCount={countActiveSetupFilters(filters)}
        onPressFilters={() => setIsFilterPanelOpen((wasOpen) => !wasOpen)}
        autoFocus={!recipeSearch.isSearchActive}
      />

      <ScrollView style={styles.results} contentContainerStyle={styles.resultList} keyboardShouldPersistTaps="handled">
        {isFilterPanelOpen ? (
          <FormScope form={filterForm}>
            <SearchFilterPanel filters={filters} onClear={clearFilters} kitchenName={activeKitchen?.name} />
          </FormScope>
        ) : null}
        <SearchResults {...recipeSearch} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: spacing.lg,
    padding: spacing.xl,
    backgroundColor: colors.surface,
  },
  results: {
    flex: 1,
  },
  resultList: {
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
});
