import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";
import { countActiveSetupFilters, type SearchFilters } from "../../lib/api-recipe";
import { Button } from "../ui/Button";
import { SettingRow } from "../ui/SettingRow";
import { ServingsStepper } from "../form/ServingsStepper";
import { TagInput } from "../form/TagInput";

type Props = {
  filters: SearchFilters;
  onChangeFilters: (filterChanges: Partial<SearchFilters>) => void;
  onClear: () => void;
  // Shown instead of the default title when the conditions match a kitchen.
  kitchenName?: string | null;
};

export function SearchFilterPanel({ filters, onChangeFilters, onClear, kitchenName }: Props) {
  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Text style={styles.title}>{kitchenName ? `「${kitchenName}」の条件` : "絞り込み"}</Text>
        {countActiveSetupFilters(filters) > 0 ? (
          <Button label="すべて解除" variant="text" onPress={onClear} />
        ) : null}
      </View>

      <SettingRow
        title="人数"
        hint="その人数のレシピだけ"
        hasTopDivider
        control={<ServingsStepper servings={filters.servings} onChangeServings={(servings) => onChangeFilters({ servings })} isClearable />}
      />

      <SettingRow title="器具" hint="選んだ器具だけで作れるレシピ" hasTopDivider>
        <TagInput selectedTags={filters.tools} onChangeTags={(tools) => onChangeFilters({ tools })} placeholder="持っている器具を入力" />
      </SettingRow>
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
});
