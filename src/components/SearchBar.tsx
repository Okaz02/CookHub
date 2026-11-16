import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import { formatSetup } from "../lib/api-recipe";
import type { Kitchen } from "../lib/api-user";
import { KITCHEN_COLORS } from "./KitchenCard";
import { IconButton } from "./IconButton";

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
          {kitchens.map((kitchen, index) => {
            const active = kitchen.id === activeKitchenId;
            const color = KITCHEN_COLORS[index % KITCHEN_COLORS.length];
            return (
              <Pressable
                key={kitchen.id}
                style={[styles.kitchen, { borderColor: color }, active && { backgroundColor: color }]}
                onPress={() => onSelectKitchen?.(kitchen)}
              >
                <MaterialIcons name={active ? "check" : "kitchen"} size={14} color={active ? colors.linenCream : color} />
                <Text style={[styles.kitchenName, active && styles.kitchenTextActive]}>{kitchen.name}</Text>
                <Text style={[styles.kitchenSetup, active && styles.kitchenTextActive]} numberOfLines={1}>
                  {formatSetup(kitchen)}
                </Text>
              </Pressable>
            );
          })}
          <Pressable style={[styles.kitchen, styles.manage]} onPress={() => router.push("/tabs/kitchens")}>
            <MaterialIcons name={kitchens.length > 0 ? "edit" : "add"} size={14} color={colors.onSurfaceVariant} />
            <Text style={styles.kitchenSetup}>{kitchens.length > 0 ? "マイキッチン" : "マイキッチンを登録"}</Text>
          </Pressable>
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
  kitchen: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: 220,
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 15,
    borderWidth: 1.5,
    backgroundColor: colors.surfaceContainerLowest,
  },
  kitchenName: {
    flexShrink: 0,
    fontSize: 12,
    fontWeight: "700",
    color: colors.onSurface,
  },
  kitchenSetup: {
    flexShrink: 1,
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  kitchenTextActive: {
    color: colors.linenCream,
  },
  manage: {
    borderStyle: "dashed",
    borderColor: colors.outlineVariant,
  },
});
