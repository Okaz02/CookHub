import { StyleSheet, Text, View } from "react-native";
import { textStyles, spacing } from "../../theme";
import { countActiveSetupFilters, type SearchFilters } from "../../lib/api-recipe";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { CornerAvoidingView } from "../ui/CornerAvoidingView";
import { SettingRow } from "../ui/SettingRow";
import { ServingsStepper } from "../form/ServingsStepper";
import { TagInput } from "../form/TagInput";

type Props = {
  filters: SearchFilters;
  onClear: () => void;
  // Shown instead of the default title when the conditions match a kitchen.
  kitchenName?: string | null;
};

export function SearchFilterPanel({ filters, onClear, kitchenName }: Props) {
  return (
    <Card>
      <View style={styles.filterRows}>
        <View style={styles.header}>
          <CornerAvoidingView>
            <Text style={styles.title}>{kitchenName ? `「${kitchenName}」の条件` : "絞り込み"}</Text>
          </CornerAvoidingView>
          {countActiveSetupFilters(filters) > 0 ? (
            <Button label="すべて解除" variant="text" onPress={onClear} />
          ) : null}
        </View>

        <SettingRow
          title="人数"
          hint="その人数のレシピだけ"
          hasTopDivider
          control={<ServingsStepper name="servings" isClearable />}
        />

        <SettingRow title="器具" hint="選んだ器具だけで作れるレシピ" hasTopDivider>
          <TagInput name="tools" placeholder="持っている器具を入力" />
        </SettingRow>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: textStyles.heading,
  filterRows: {
    gap: spacing.md,
  },
});
