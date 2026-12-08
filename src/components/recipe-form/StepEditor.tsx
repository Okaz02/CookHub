import type { Dispatch, SetStateAction } from "react";
import { StyleSheet, Text, View } from "react-native";
import { TextField } from "../ui/TextField";
import { colors } from "../../theme";
import { moveItem } from "../../lib/api-recipe";
import { createEmptyStepDraft, removeLine, updateLine, type StepDraft } from "../../lib/recipe-draft";
import { ImageField } from "../form/ImageField";
import { RowControls } from "../ui/RowControls";
import { Button } from "../ui/Button";
import { formStyles } from "./formStyles";

type Props = {
  steps: StepDraft[];
  onChange: Dispatch<SetStateAction<StepDraft[]>>;
  token: string;
};

export function StepEditor({ steps, onChange, token }: Props) {

  const update = (key: string, patch: Partial<StepDraft>) => onChange((prev) => updateLine(prev, key, patch));

  return (
    <View style={formStyles.field}>
      <Text style={formStyles.sectionTitle}>作り方</Text>
      {steps.map((step, index) => (
        <View key={step.key} style={styles.card}>
          <View style={styles.header}>
            <View style={styles.number}>
              <Text style={styles.numberText}>{index + 1}</Text>
            </View>
            <RowControls
              rowIndex={index}
              rowCount={steps.length}
              onMove={(offset) => onChange((prev) => moveItem(prev, index, offset))}
              onRemove={() => onChange((prev) => removeLine(prev, step.key, createEmptyStepDraft))}
            />
          </View>
          <View style={styles.body}>
            <TextField
              style={styles.text}
              multiline
              value={step.body}
              onChangeText={(text) => update(step.key, { body: text })}
              placeholder="手順を入力"
            />
            <ImageField imageUrl={step.image_url} onChangeImageUrl={(url) => update(step.key, { image_url: url })} token={token} label="写真" width={88} />
          </View>
        </View>
      ))}
      <Button label="手順を追加" icon="add" variant="dashed" onPress={() => onChange((prev) => [...prev, createEmptyStepDraft()])} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  number: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.roastedBean,
    alignItems: "center",
    justifyContent: "center",
  },
  numberText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.linenCream,
  },
  body: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  text: {
    flex: 1,
  },
});
