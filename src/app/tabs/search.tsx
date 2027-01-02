import { useCallback, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  countActiveSetupFilters,
  EMPTY_SEARCH_FILTERS,
  filtersFromSearchUrlParams,
  filtersFromSetup,
  hasSameSetup,
  type SearchFilters,
  type SearchUrlParams,
} from "@/lib/api-recipe";
import type { Kitchen } from "@/lib/api-schema";
import { fetchMyKitchens } from "@/lib/api-user";
import { useAuth } from "@/context/AuthContext";
import { useDelayedBlur } from "@/hooks/useDelayedBlur";
import { useFocusedRequest } from "@/hooks/useFocusedRequest";
import { useRecipeSearch } from "@/hooks/useRecipeSearch";
import { ServingsStepper } from "@/components/form/ServingsStepper";
import { TagInput } from "@/components/form/TagInput";
import { RECIPE_CARD_WIDTH, RecipeCard } from "@/components/recipe/RecipeList";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { ChipRow } from "@/components/ui/ChipRow";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconButton } from "@/components/ui/IconButton";
import { Screen } from "@/components/ui/Screen";
import { SearchInput } from "@/components/ui/SearchInput";
import { SettingRow } from "@/components/ui/SettingRow";
import { UserList } from "@/components/user/UserList";
import { colors, componentStyles, radii, spacing } from "@/theme";
import { Text } from "@/components/ui/Text";

export default function Search() {
  const searchUrlParams = useLocalSearchParams<SearchUrlParams & { filters?: string }>();
  return <SearchScreen key={JSON.stringify(searchUrlParams)} initialFilters={filtersFromSearchUrlParams(searchUrlParams)} shouldOpenFilters={searchUrlParams.filters === "1"} />;
}

function SearchScreen({ initialFilters, shouldOpenFilters }: { initialFilters: SearchFilters; shouldOpenFilters: boolean }) {
  const accessToken = useAuth().accessToken!;
  const filterForm = useForm({ defaultValues: initialFilters });
  const filters = useWatch({ control: filterForm.control }) as SearchFilters;
  const activeFilterCount = countActiveSetupFilters(filters);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(shouldOpenFilters || activeFilterCount > 0);
  const [typedToolName, setTypedToolName] = useState("");
  const { isSearchActive, searchResults, isLoading, nextPart } = useRecipeSearch(filters, accessToken);
  const hasNoMatches = searchResults !== null && searchResults.recipes.length === 0 && searchResults.users.length === 0;
  const searchFocus = useDelayedBlur(!isSearchActive);

  const clearFiltersButton = activeFilterCount > 0 && <Button label="すべて解除" variant="text" onPress={clearFilters} />;
  const recipeCards = (searchResults?.recipes ?? []).map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />);

  function clearFilters() {
    filterForm.reset({ ...EMPTY_SEARCH_FILTERS, searchText: filters.searchText });
  }

  function applyKitchen(kitchen: Kitchen | null) {
    if (kitchen) {
      filterForm.reset(filtersFromSetup(kitchen, filters.searchText));
    } else {
      clearFilters();
    }
    setIsFilterPanelOpen(true);
  }

  return (
    <Screen preset="fixed">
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

        <KitchenChips filters={filters} isSearchFocused={searchFocus.isFocused} onSelect={applyKitchen} />
      </View>

      <Screen preset="cards" rows={recipeCards} minCardWidth={RECIPE_CARD_WIDTH} nextPart={nextPart}>
        {isFilterPanelOpen && (
          <FormProvider {...filterForm}>
            <Card style={styles.filterPanel}>
              <View style={styles.filterHeader}>
                <Text preset="heading">絞り込み</Text>
                {clearFiltersButton}
              </View>
              <SettingRow
                title="人数"
                info="この人数のレシピを先に出します。"
                hasTopDivider
                control={<ServingsStepper variant="clearable" />}
              />
              <SettingRow title="器具" info="器具が多く合うレシピを先に出します。「ガス」で「ガスコンロ」のように、似た名前にも合います。" hasTopDivider>
                <TagInput typedText={typedToolName} onChangeTypedText={setTypedToolName} placeholder="持っている器具を入力" />
              </SettingRow>
            </Card>
          </FormProvider>
        )}
        {isSearchActive && isLoading && <ActivityIndicator color={colors.roastedBean} />}
        {!!searchResults?.users.length && (
          <View style={componentStyles.readingColumn}>
            <UserList users={searchResults.users} />
          </View>
        )}
        {hasNoMatches && !isLoading && <EmptyState icon="search-off">見つかりませんでした</EmptyState>}
      </Screen>
    </Screen>
  );
}

type KitchenChipsProps = {
  filters: SearchFilters;
  isSearchFocused: boolean;
  onSelect: (kitchen: Kitchen | null) => void;
};

function KitchenChips({ filters, isSearchFocused, onSelect }: KitchenChipsProps) {
  const router = useRouter();
  const accessToken = useAuth().accessToken!;
  const fetchKitchens = useCallback(() => fetchMyKitchens(accessToken), [accessToken]);
  const { data: kitchens } = useFocusedRequest(fetchKitchens, "マイキッチンを読み込めませんでした。");
  const activeKitchen = kitchens?.find((kitchen) => hasSameSetup(filtersFromSetup(kitchen), filters)) ?? null;
  const isUseful = isSearchFocused || filters.searchText !== "" || activeKitchen !== null;
  if (kitchens === null || !isUseful) return null;

  return (
    <ChipRow layout="scroll">
      {kitchens.map((kitchen) => {
        const isActive = kitchen.id === activeKitchen?.id;
        return <Chip key={kitchen.id} label={kitchen.name} icon="kitchen" isSelected={isActive} onPress={() => onSelect(isActive ? null : kitchen)} />;
      })}
      <Chip
        label={kitchens.length > 0 ? "マイキッチン" : "マイキッチンを登録"}
        icon={kitchens.length > 0 ? "edit" : "add"}
        onPress={() => router.push("/tabs/kitchens")}
      />
    </ChipRow>
  );
}

const styles = StyleSheet.create({
  searchBar: {
    gap: spacing.sm,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.xl,
    ...componentStyles.readingColumn,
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
  filterPanel: {
    gap: spacing.md,
    ...componentStyles.readingColumn,
  },
  filterHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
