import { useRef, type Dispatch, type SetStateAction } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "../../theme";
import { moveItem } from "../../lib/api-recipe";
import { issuesFor, type CheckIssue } from "../../lib/recipe-check";
import { emptyStep, removeLine, updateLine, type StepDraft } from "../../lib/recipe-draft";
import { useDelayedBlur } from "../../hooks/useDelayedBlur";
import { ImageField } from "../form/ImageField";
import { IssueNotes } from "../form/IssueNotes";
import { RowControls } from "../ui/RowControls";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { formStyles } from "./formStyles";

type Props = {
  steps: StepDraft[];
  onChange: Dispatch<SetStateAction<StepDraft[]>>;
  // Offered as chips while a step is being written, so names match the ingredient list.
  ingredientNames: string[];
  issues: CheckIssue[];
  token: string;
};

export function StepEditor({ steps, onChange, ingredientNames, issues, token }: Props) {
  const focused = useDelayedBlur<string>();
  const selection = useRef<Record<string, number>>({});

  const update = (key: string, patch: Partial<StepDraft>) => onChange((prev) => updateLine(prev, key, patch));

  function insertName(step: StepDraft, name: string) {
    focused.keep();
    const at = Math.min(selection.current[step.key] ?? step.body.length, step.body.length);
    selection.current[step.key] = at + name.length;
    update(step.key, { body: step.body.slice(0, at) + name + step.body.slice(at) });
  }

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
              index={index}
              count={steps.length}
              onMove={(offset) => onChange((prev) => moveItem(prev, index, offset))}
              onRemove={() => onChange((prev) => removeLine(prev, step.key, emptyStep))}
            />
          </View>
          <View style={styles.body}>
            <TextInput
              style={[formStyles.input, formStyles.multiline, styles.text]}
              multiline
              value={step.body}
              onChangeText={(text) => update(step.key, { body: text })}
              onFocus={() => focused.focus(step.key)}
              onBlur={focused.blur}
              onSelectionChange={(event) => {
                selection.current[step.key] = event.nativeEvent.selection.end;
              }}
              placeholder="手順を入力"
            />
            <ImageField value={step.image_url} onChange={(url) => update(step.key, { image_url: url })} token={token} label="写真" width={88} />
          </View>
          {focused.focused === step.key && ingredientNames.length > 0 ? (
            <ChipRow style={styles.chips}>
              {ingredientNames.map((name) => (
                <Chip key={name} label={name} onPress={() => insertName(step, name)} />
              ))}
            </ChipRow>
          ) : null}
          <IssueNotes issues={issuesFor(issues, "steps", index)} />
        </View>
      ))}
      <Button label="手順を追加" icon="add" variant="dashed" onPress={() => onChange((prev) => [...prev, emptyStep()])} />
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
  chips: {
    marginTop: 8,
  },
});
