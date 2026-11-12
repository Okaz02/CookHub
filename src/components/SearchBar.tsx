import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import { formatSetup } from "../lib/api-recipe";
import type { Kitchen } from "../lib/api-user";
import { KITCHEN_COLORS } from "./KitchenCard";

// Lets a tap on a kitchen chip land before the blur hides the row.
const BLUR_DELAY_MS = 200;

type Props = {
  query: string;
  onChangeQuery: (query: string) => void;
  onSubmit?: () => void;
  kitchens: Kitchen[] | null | undefined;
  activeKitchenId: number | null;
  onSelectKitchen: (kitchen: Kitchen) => void;
  filterCount: number;
  filtersOpen?: boolean;
  onPressFilters: () => void;
  autoFocus?: boolean;
};

export function SearchBar({
  query,
  onChangeQuery,
  onSubmit,
  kitchens,
  activeKitchenId,
  onSelectKitchen,
  filterCount,
  filtersOpen = false,
  onPressFilters,
  autoFocus = false,
}: Props) {
  const router = useRouter();
  const [focused, setFocused] = useState(autoFocus);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showKitchens = kitchens !== null && kitchens !== undefined && (focused || query !== "" || activeKitchenId !== null);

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
        <View style={styles.box}>
          <MaterialIcons name="search" size={20} color={colors.outline} />
          <TextInput
            style={styles.input}
            placeholder="レシピ名・材料・作者で検索"
            placeholderTextColor={colors.outline}
            value={query}
            onChangeText={onChangeQuery}
            onSubmitEditing={onSubmit}
            onFocus={handleFocus}
            onBlur={handleBlur}
            autoFocus={autoFocus}
            returnKeyType="search"
          />
          {query ? (
            <Pressable onPress={() => onChangeQuery("")} hitSlop={8}>
              <MaterialIcons name="cancel" size={18} color={colors.outline} />
            </Pressable>
          ) : null}
        </View>
        <Pressable style={[styles.filterButton, filtersOpen && styles.filterButtonActive]} onPress={onPressFilters}>
          <MaterialIcons name="tune" size={20} color={filtersOpen ? colors.linenCream : colors.roastedBean} />
          {filterCount > 0 ? <Text style={styles.filterCount}>{filterCount}</Text> : null}
        </Pressable>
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
                onPress={() => onSelectKitchen(kitchen)}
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
  input: {
    flex: 1,
    height: "100%",
    color: colors.onSurface,
  },
  filterButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  filterButtonActive: {
    backgroundColor: colors.roastedBean,
    borderColor: colors.roastedBean,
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
