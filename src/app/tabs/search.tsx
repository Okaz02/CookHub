import { useMemo, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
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
import { ServingsStepper } from "../../components/form/ServingsStepper";
import { TagInput } from "../../components/form/TagInput";
import { RecipeList } from "../../components/recipe/RecipeList";
import { SearchBar } from "../../components/search/SearchBar";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { CornerAvoidingView } from "../../components/ui/CornerAvoidingView";
import { EmptyState } from "../../components/ui/EmptyState";
import { SettingRow } from "../../components/ui/SettingRow";
import { UserList } from "../../components/user/UserList";
import { colors, spacing, textStyles } from "../../theme";

export default function Search() {
  const searchUrlParams = useLocalSearchParams<SearchUrlParams & { filters?: string }>();
  return <SearchScreen key={JSON.stringify(searchUrlParams)} initialFilters={filtersFromSearchUrlParams(searchUrlParams)} shouldOpenFilters={searchUrlParams.filters === "1"} />;
}

function SearchScreen({ initialFilters, shouldOpenFilters }: { initialFilters: SearchFilters; shouldOpenFilters: boolean }) {
  const { accessToken } = useAuth();
  const filterForm = useForm({ defaultValues: initialFilters });
  const filters = useWatch({ control: filterForm.control }) as SearchFilters;
  const activeFilterCount = countActiveSetupFilters(filters);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(shouldOpenFilters || countActiveSetupFilters(initialFilters) > 0);
  const { isSearchActive, searchResults, isLoading } = useRecipeSearch(filters, accessToken);
  const hasNoMatches = searchResults !== null && searchResults.recipes.length === 0 && searchResults.users.length === 0;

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
        activeFilterCount={activeFilterCount}
        onPressFilters={() => setIsFilterPanelOpen((wasOpen) => !wasOpen)}
        autoFocus={!isSearchActive}
      />

      <ScrollView style={styles.results} contentContainerStyle={styles.resultList} keyboardShouldPersistTaps="handled">
        {isFilterPanelOpen && (
          <FormProvider {...filterForm}>
            <Card style={styles.filterPanel}>
              <View style={styles.filterHeader}>
                <CornerAvoidingView>
                  <Text style={styles.filterTitle}>{activeKitchen ? `「${activeKitchen.name}」の条件` : "絞り込み"}</Text>
                </CornerAvoidingView>
                {activeFilterCount > 0 && <Button label="すべて解除" variant="text" onPress={clearFilters} />}
              </View>
              <SettingRow title="人数" hint="その人数のレシピだけ" hasTopDivider control={<ServingsStepper name="servings" isClearable />} />
              <SettingRow title="器具" hint="選んだ器具だけで作れるレシピ" hasTopDivider>
                <TagInput name="tools" placeholder="持っている器具を入力" />
              </SettingRow>
            </Card>
          </FormProvider>
        )}
        {!isSearchActive && <EmptyState icon="search">レシピを探す</EmptyState>}
        {isSearchActive && isLoading && <ActivityIndicator color={colors.roastedBean} />}
        {searchResults !== null && <UserList users={searchResults.users} />}
        {searchResults !== null && <RecipeList recipes={searchResults.recipes} />}
        {hasNoMatches && !isLoading && <EmptyState icon="search-off">見つかりませんでした</EmptyState>}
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
  filterPanel: {
    gap: spacing.md,
  },
  filterHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  filterTitle: textStyles.heading,
});
