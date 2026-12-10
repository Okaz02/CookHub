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
  onChangeSteps: Dispatch<SetStateAction<StepDraft[]>>;
  accessToken: string;
};

export function StepEditor({ steps, onChangeSteps, accessToken }: Props) {

  const updateStep = (key: string, changes: Partial<StepDraft>) => onChangeSteps((previousSteps) => updateLine(previousSteps, key, changes));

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
              onMove={(offset) => onChangeSteps((previousSteps) => moveItem(previousSteps, index, offset))}
              onRemove={() => onChangeSteps((previousSteps) => removeLine(previousSteps, step.key, createEmptyStepDraft))}
            />
          </View>
          <View style={styles.body}>
            <TextField
              style={styles.text}
              multiline
              value={step.body}
              onChangeText={(stepBody) => updateStep(step.key, { body: stepBody })}
              placeholder="手順を入力"
            />
            <ImageField imageUrl={step.image_url} onChangeImageUrl={(imageUrl) => updateStep(step.key, { image_url: imageUrl })} accessToken={accessToken} label="写真" width={88} />
          </View>
        </View>
      ))}
      <Button label="手順を追加" icon="add" variant="dashed" onPress={() => onChangeSteps((previousSteps) => [...previousSteps, createEmptyStepDraft()])} />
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
    width: 24,
    height: 24,
    borderRadius: 999,
    backgroundColor: colors.roastedBean,
    alignItems: "center",
    justifyContent: "center",
  },
  numberText: {
    fontSize: 12,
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
