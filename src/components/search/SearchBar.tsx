import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import type { Kitchen } from "../../lib/api-user";
import { Chip } from "../ui/Chip";
import { IconButton } from "../ui/IconButton";

// Lets a tap on a kitchen chip land before the blur hides the row.
const KITCHEN_ROW_BLUR_DELAY_MS = 200;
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
  isFilterPanelOpen?: boolean;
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
  isFilterPanelOpen = false,
  autoFocus = false,
}: Props) {
  const router = useRouter();
  const [isInputFocused, setIsInputFocused] = useState(autoFocus);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shouldShowKitchens = !!kitchens && !!onSelectKitchen && (isInputFocused || searchText !== "" || activeKitchenId !== null);

  useEffect(() => () => {
    if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
  }, []);

  function showKitchensWhileFocused() {
    if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    setIsInputFocused(true);
  }

  function hideKitchensAfterBlur() {
    blurTimerRef.current = setTimeout(() => setIsInputFocused(false), KITCHEN_ROW_BLUR_DELAY_MS);
  }

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {onPressInput ? (
          <Pressable style={styles.box} onPress={onPressInput} accessibilityRole="search">
            <MaterialIcons name="search" size={24} color={colors.outline} />
            <Text style={styles.placeholder}>{SEARCH_PLACEHOLDER}</Text>
          </Pressable>
        ) : (
          <View style={styles.box}>
            <MaterialIcons name="search" size={24} color={colors.outline} />
            <TextInput
              style={styles.input}
              placeholder={SEARCH_PLACEHOLDER}
              placeholderTextColor={colors.outline}
              value={searchText}
              onChangeText={onChangeSearchText}
              onFocus={showKitchensWhileFocused}
              onBlur={hideKitchensAfterBlur}
              autoFocus={autoFocus}
              returnKeyType="search"
            />
            {searchText ? (
              <IconButton icon="cancel" label="入力を消す" variant="plain" color={colors.outline} onPress={() => onChangeSearchText?.("")} />
            ) : null}
          </View>
        )}
        {onPressFilters ? (
          <View>
            <IconButton icon="tune" label="絞り込み" size={44} variant={isFilterPanelOpen ? "filled" : "outlined"} onPress={onPressFilters} />
            {activeFilterCount > 0 ? <Text style={styles.filterCount}>{activeFilterCount}</Text> : null}
          </View>
        ) : null}
      </View>

      {shouldShowKitchens ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.kitchens}>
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
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  row: {
    flexDirection: "row",
    gap: 8,
  },
  box: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  placeholder: {
    flex: 1,
    fontSize: 12,
    color: colors.outline,
  },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 12,
    color: colors.onSurface,
  },
  filterCount: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 999,
    overflow: "hidden",
    textAlign: "center",
    fontSize: 11,
    color: colors.linenCream,
    backgroundColor: colors.dustyRose,
  },
  kitchens: {
    gap: 4,
  },
});
