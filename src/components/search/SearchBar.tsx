import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, textStyles, radii, spacing } from "../../theme";
import type { Kitchen } from "../../lib/api-user";
import { Chip } from "../ui/Chip";
import { ChipRow } from "../ui/ChipRow";
import { IconButton } from "../ui/IconButton";
import { SearchInput } from "../ui/SearchInput";
import { useDelayedBlur } from "../../hooks/useDelayedBlur";

const SEARCH_PLACEHOLDER = "レシピ名・材料・作者で検索";

type Props = {
  // When set, the bar is only an entrance: tapping the field calls this instead of typing.
  onPressInput?: () => void;
  // The filter button is shown only where filters can be edited.
  onPressFilters?: () => void;
  searchText?: string;
  onChangeSearchText?: (query: string) => void;
  kitchens?: Kitchen[] | null;
  activeKitchenId?: number | null;
  onSelectKitchen?: (kitchen: Kitchen) => void;
  activeFilterCount?: number;
  autoFocus?: boolean;
};

export function SearchBar({
  onPressFilters,
  onPressInput,
  searchText = "",
  onChangeSearchText,
  kitchens,
  activeKitchenId = null,
  onSelectKitchen,
  activeFilterCount = 0,
  autoFocus = false,
}: Props) {
  const router = useRouter();
  const searchFocus = useDelayedBlur(autoFocus);
  const shouldShowKitchens = !!kitchens && !!onSelectKitchen && (searchFocus.isFocused || searchText !== "" || activeKitchenId !== null);

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <SearchInput
          icon="search"
          style={styles.searchInput}
          placeholder={SEARCH_PLACEHOLDER}
          onPress={onPressInput}
          value={searchText}
          onChangeText={onChangeSearchText}
          onFocus={searchFocus.focus}
          onBlur={searchFocus.blurAfterDelay}
          autoFocus={autoFocus}
          returnKeyType="search"
        />
        {onPressFilters ? (
          <View>
            <IconButton icon="tune" label="絞り込み" onPress={onPressFilters} />
            {activeFilterCount > 0 ? <Text style={styles.filterCount}>{activeFilterCount}</Text> : null}
          </View>
        ) : null}
      </View>

      {shouldShowKitchens ? (
        <ChipRow layout="scroll">
          {kitchens.map((kitchen) => {
            const isSelectedKitchen = kitchen.id === activeKitchenId;
            return (
              <Chip
                key={kitchen.id}
                label={kitchen.name}
                icon={isSelectedKitchen ? "check" : "kitchen"}
                isSelected={isSelectedKitchen}
                onPress={() => onSelectKitchen?.(kitchen)}
              />
            );
          })}
          <Chip
            label={kitchens.length > 0 ? "マイキッチン" : "マイキッチンを登録"}
            icon={kitchens.length > 0 ? "edit" : "add"}
            onPress={() => router.push("/tabs/kitchens")}
          />
        </ChipRow>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
  },
  filterCount: {
    ...textStyles.meta,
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
});
