import { useCallback, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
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
import { useDelayedBlur } from "../../hooks/useDelayedBlur";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { useRecipeSearch } from "../../hooks/useRecipeSearch";
import { ServingsStepper } from "../../components/form/ServingsStepper";
import { TagInput } from "../../components/form/TagInput";
import { RecipeList } from "../../components/recipe/RecipeList";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Chip } from "../../components/ui/Chip";
import { ChipRow } from "../../components/ui/ChipRow";
import { CornerAvoidingView } from "../../components/ui/CornerAvoidingView";
import { EmptyState } from "../../components/ui/EmptyState";
import { IconButton } from "../../components/ui/IconButton";
import { Screen } from "../../components/ui/Screen";
import { SearchInput } from "../../components/ui/SearchInput";
import { SettingRow } from "../../components/ui/SettingRow";
import { UserList } from "../../components/user/UserList";
import { colors, radii, spacing } from "../../theme";
import { Text } from "../../components/ui/Text";

export default function Search() {
  const searchUrlParams = useLocalSearchParams<SearchUrlParams & { filters?: string }>();
  return <SearchScreen key={JSON.stringify(searchUrlParams)} initialFilters={filtersFromSearchUrlParams(searchUrlParams)} shouldOpenFilters={searchUrlParams.filters === "1"} />;
}

function SearchScreen({ initialFilters, shouldOpenFilters }: { initialFilters: SearchFilters; shouldOpenFilters: boolean }) {
  const router = useRouter();
  const accessToken = useAuth().accessToken!;
  const filterForm = useForm({ defaultValues: initialFilters });
  const filters = useWatch({ control: filterForm.control }) as SearchFilters;
  const activeFilterCount = countActiveSetupFilters(filters);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(shouldOpenFilters || activeFilterCount > 0);
  const [typedToolName, setTypedToolName] = useState("");
  const { isSearchActive, searchResults, isLoading } = useRecipeSearch(filters, accessToken);
  const hasNoMatches = searchResults !== null && searchResults.recipes.length === 0 && searchResults.users.length === 0;
  const searchFocus = useDelayedBlur(!isSearchActive);

  const fetchKitchens = useCallback(() => fetchMyKitchens(accessToken), [accessToken]);
  const { data: kitchens } = useFocusedRequest(fetchKitchens, "マイキッチンを読み込めませんでした。");
  const activeKitchen = kitchens?.find((kitchen) => hasSameSetup(filtersFromSetup(kitchen), filters)) ?? null;
  const shouldShowKitchens = kitchens !== null && (searchFocus.isFocused || filters.searchText !== "" || activeKitchen !== null);

  const filterTitle = activeKitchen ? `「${activeKitchen.name}」の条件` : "絞り込み";
  const clearFiltersButton = activeFilterCount > 0 && <Button label="すべて解除" variant="text" onPress={clearFilters} />;

  function clearFilters() {
    filterForm.reset({ ...EMPTY_SEARCH_FILTERS, searchText: filters.searchText });
  }

  function selectKitchen(kitchen: Kitchen) {
    if (kitchen.id === activeKitchen?.id) {
      clearFilters();
    } else {
      filterForm.reset(filtersFromSetup(kitchen, filters.searchText));
    }
    setIsFilterPanelOpen(true);
  }

  return (
    <Screen preset="fixed">
      <View style={styles.page}>
        <View style={styles.searchBar}>
          <View style={styles.searchRow}>
            <SearchInput
              icon="search"
              style={styles.searchInput}
              placeholder="レシピ名・材料・作者で検索"
              value={filters.searchText}
              onChangeText={(searchText) => filterForm.setValue("searchText", searchText)}
              onFocus={searchFocus.focus}
              onBlur={searchFocus.blurAfterDelay}
              autoFocus={!isSearchActive}
              returnKeyType="search"
            />
            <View>
              <IconButton icon="tune" label="絞り込み" onPress={() => setIsFilterPanelOpen((wasOpen) => !wasOpen)} />
              {activeFilterCount > 0 && <Text preset="meta" style={styles.filterCount}>{activeFilterCount}</Text>}
            </View>
          </View>

          {shouldShowKitchens && (
            <ChipRow layout="scroll">
              {kitchens.map((kitchen) => {
                const isActiveKitchen = kitchen.id === activeKitchen?.id;
                return (
                  <Chip
                    key={kitchen.id}
                    label={kitchen.name}
                    icon={isActiveKitchen ? "check" : "kitchen"}
                    isSelected={isActiveKitchen}
                    onPress={() => selectKitchen(kitchen)}
                  />
                );
              })}
              <Chip
                label={kitchens.length > 0 ? "マイキッチン" : "マイキッチンを登録"}
                icon={kitchens.length > 0 ? "edit" : "add"}
                onPress={() => router.push("/tabs/kitchens")}
              />
            </ChipRow>
          )}
        </View>

        <ScrollView style={styles.results} contentContainerStyle={styles.resultList} keyboardShouldPersistTaps="handled">
          {isFilterPanelOpen && (
            <FormProvider {...filterForm}>
              <Card style={styles.filterPanel}>
                <View style={styles.filterHeader}>
                  <CornerAvoidingView>
                    <Text preset="heading">{filterTitle}</Text>
                  </CornerAvoidingView>
                  {clearFiltersButton}
                </View>
                <SettingRow title="人数" hint="その人数のレシピだけ" hasTopDivider control={<ServingsStepper variant="clearable" />} />
                <SettingRow title="器具" hint="たくさん一致するレシピから順に出ます" hasTopDivider>
                  <TagInput typedText={typedToolName} onChangeTypedText={setTypedToolName} placeholder="持っている器具を入力" />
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    gap: spacing.lg,
    padding: spacing.xl,
  },
  searchBar: {
    gap: spacing.sm,
  },
  searchRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
  },
  filterCount: {
    position: "absolute",
    top: -spacing.xs,
    right: -spacing.xs,
    minWidth: 16,
    height: 16,
    borderRadius: radii.pill,
    overflow: "hidden",
    textAlign: "center",
    color: colors.linenCream,
    backgroundColor: colors.dustyRose,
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
});
