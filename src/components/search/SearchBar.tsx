import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import type { Kitchen } from "../../lib/api-user";
import { Chip } from "../ui/Chip";
import { IconButton } from "../ui/IconButton";

// Lets a tap on a kitchen chip land before the blur hides the row.
const BLUR_DELAY_MS = 200;
const PLACEHOLDER = "レシピ名・材料・作者で検索";

type Props = {
  // When set, the bar is only an entrance: tapping the field calls this instead of typing.
  onPressInput?: () => void;
  // The filter button is shown only where filters can be edited.
  onPressFilters?: () => void;
  query?: string;
  onChangeQuery?: (query: string) => void;
  kitchens?: Kitchen[] | null;
  activeKitchenId?: number | null;
  onSelectKitchen?: (kitchen: Kitchen) => void;
  filterCount?: number;
  filtersOpen?: boolean;
  autoFocus?: boolean;
};

export function SearchBar({
  onPressFilters,
  onPressInput,
  query = "",
  onChangeQuery,
  kitchens,
  activeKitchenId = null,
  onSelectKitchen,
  filterCount = 0,
  filtersOpen = false,
  autoFocus = false,
}: Props) {
  const router = useRouter();
  const [focused, setFocused] = useState(autoFocus);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showKitchens = !!kitchens && !!onSelectKitchen && (focused || query !== "" || activeKitchenId !== null);

  useEffect(() => () => {
    if (blurTimer.current) clearTimeout(blurTimer.current);
  }, []);

  function handleFocus() {
    if (blurTimer.current) clearTimeout(blurTimer.current);
    setFocused(true);
  }

  function handleBlur() {
    blurTimer.current = setTimeout(() => setFocused(false), BLUR_DELAY_MS);
  }

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {onPressInput ? (
          <Pressable style={styles.box} onPress={onPressInput} accessibilityRole="search">
            <MaterialIcons name="search" size={20} color={colors.outline} />
            <Text style={styles.placeholder}>{PLACEHOLDER}</Text>
          </Pressable>
        ) : (
          <View style={styles.box}>
            <MaterialIcons name="search" size={20} color={colors.outline} />
            <TextInput
              style={styles.input}
              placeholder={PLACEHOLDER}
              placeholderTextColor={colors.outline}
              value={query}
              onChangeText={onChangeQuery}
              onFocus={handleFocus}
              onBlur={handleBlur}
              autoFocus={autoFocus}
              returnKeyType="search"
            />
            {query ? (
              <IconButton icon="cancel" label="入力を消す" variant="plain" color={colors.outline} onPress={() => onChangeQuery?.("")} />
            ) : null}
          </View>
        )}
        {onPressFilters ? (
          <View>
            <IconButton icon="tune" label="絞り込み" size={44} variant={filtersOpen ? "filled" : "outlined"} onPress={onPressFilters} />
            {filterCount > 0 ? <Text style={styles.filterCount}>{filterCount}</Text> : null}
          </View>
        ) : null}
      </View>

      {showKitchens ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.kitchens}>
          {kitchens.map((kitchen) => {
            const active = kitchen.id === activeKitchenId;
            return (
              <Chip
                key={kitchen.id}
                label={kitchen.name}
                icon={active ? "check" : "kitchen"}
                isSelected={active}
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
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
  },
  placeholder: {
    flex: 1,
    color: colors.outline,
  },
  input: {
    flex: 1,
    height: "100%",
    color: colors.onSurface,
  },
  filterCount: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    overflow: "hidden",
    textAlign: "center",
    fontSize: 11,
    color: colors.linenCream,
    backgroundColor: colors.dustyRose,
  },
  kitchens: {
    gap: 6,
  },
});
