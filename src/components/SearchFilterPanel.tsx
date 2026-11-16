import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { colors } from "../theme";
import { countFilters, HEAT_PRESETS, TOOL_PRESETS, type SearchFilters } from "../lib/api-recipe";
import { FilterGroup } from "./FilterGroup";
import { ServingsFilter } from "./ServingsFilter";
import { TagInput } from "./TagInput";

type Props = {
  filters: SearchFilters;
  onChange: (patch: Partial<SearchFilters>) => void;
  onClear: () => void;
  // Shown instead of the default title when the conditions match a kitchen.
  kitchenName?: string | null;
};

export function SearchFilterPanel({ filters, onChange, onClear, kitchenName }: Props) {
  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Text style={styles.title}>{kitchenName ? `「${kitchenName}」の条件` : "絞り込み"}</Text>
        {countFilters(filters) > 0 ? (
          <Pressable onPress={onClear}>
            <Text style={styles.clear}>すべて解除</Text>
          </Pressable>
        ) : null}
      </View>

      <FilterGroup
        title="人数"
        hint="合う人数を先に表示"
        trailing={<ServingsFilter value={filters.servings} onChange={(servings) => onChange({ servings })} />}
      />

      <FilterGroup title="熱源" hint="選んだどれかで作れるレシピ">
        <TagInput kind="heat" presets={HEAT_PRESETS} selected={filters.heat} onChange={(heat) => onChange({ heat })} placeholder="熱源を入力" />
      </FilterGroup>

      <FilterGroup
        title="調理器具"
        hint="持っている器具だけで作れるレシピ"
        trailing={<Switch value={filters.tools !== null} onValueChange={(on) => onChange({ tools: on ? [] : null })} />}
      >
        {filters.tools !== null ? (
          <TagInput
            kind="tool"
            presets={TOOL_PRESETS}
            selected={filters.tools}
            onChange={(tools) => onChange({ tools })}
            placeholder="持っている器具を入力"
          />
        ) : null}
      </FilterGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surfaceContainerLow,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  clear: {
    fontSize: 12,
    color: colors.dustyRose,
  },
});
