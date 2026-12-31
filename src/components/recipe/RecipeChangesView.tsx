import { StyleSheet, View } from "react-native";
import { colors, radii, spacing } from "../../theme";
import { Text } from "../ui/Text";
import { PLACEHOLDER_IMAGE, RemoteImage } from "../ui/RemoteImage";
import { Badge, type BadgeVariant } from "../ui/Badge";
import { formatGramsDelta, formatIngredientAmount, type ChangedAmount, type ChangedField, type ChangeRow, type RecipeChanges } from "../../lib/api-recipe";
import { Card } from "../ui/Card";

type ChangeSectionKey = RecipeChanges[number]["section"];

const DIFF_TYPE_LABEL: Record<ChangeRow["diff_type"], string> = {
  added: "追加",
  modified: "変更",
  removed: "削除",
};

const DIFF_TYPE_BADGE_VARIANT: Record<ChangeRow["diff_type"], BadgeVariant> = {
  added: "soft",
  modified: "muted",
  removed: "destructive",
};

const CHANGE_SECTION_LABEL: Record<ChangeSectionKey, string> = {
  info: "レシピ情報",
  tools: "作る環境",
  ingredients: "材料",
  steps: "手順",
};

const DIFF_FIELD_LABEL: Record<string, string> = {
  title: "タイトル",
  description: "説明",
  thumbnail: "写真",
  servings: "人数",
  name: "名前",
  amount: "分量",
  body: "手順",
  image_url: "写真",
  sort_order: "順番",
};

function diffFieldLabel(section: ChangeSectionKey, fieldName: string) {
  // Every tools row is equipment; older 'heat' rows read the same way.
  if (section === "tools" && fieldName === "name") return "器具";
  return DIFF_FIELD_LABEL[fieldName] ?? fieldName;
}

const IMAGE_DIFF_FIELDS = new Set(["thumbnail", "image_url"]);

function formatChangedAmount(changedAmount: ChangedAmount | null) {
  if (!changedAmount) return "";
  const amountText = formatIngredientAmount(changedAmount);
  return changedAmount.grams !== null && changedAmount.unit !== "g" ? `${amountText}（${changedAmount.grams}g）` : amountText;
}

function formatChangedValue(fieldName: string, fieldValue: unknown) {
  if (fieldName === "amount") return formatChangedAmount(fieldValue as ChangedAmount | null);
  if (fieldValue === null || fieldValue === undefined) return "";
  if (fieldName === "sort_order" && typeof fieldValue === "number") return `${fieldValue + 1}番目`;
  if (fieldName === "servings") return `${fieldValue}人分`;
  return String(fieldValue);
}

// "量は同じ" for 大さじ1 → 15g, "−30g" for 150g → 120g.
function gramsChangeNote(field: ChangedField) {
  if (field.grams_delta === null || field.grams_delta === undefined) return null;
  return Math.abs(field.grams_delta) < 0.5 ? "量は同じ" : formatGramsDelta(field.grams_delta);
}

function subjectLabel(subject: ChangeRow["subject"]) {
  if (!subject) return null;
  return subject.kind === "ingredient" ? subject.name : `手順${subject.number}`;
}

function DiffFieldValue({ fieldName, displayText, style }: { fieldName: string; displayText: string; style?: object }) {
  if (IMAGE_DIFF_FIELDS.has(fieldName)) {
    if (!displayText) return <Text preset="meta" style={[styles.fieldValue, style]}>なし</Text>;
    return <RemoteImage uri={displayText} style={styles.image} placeholder={PLACEHOLDER_IMAGE.recipe} />;
  }
  return <Text preset="meta" style={[styles.fieldValue, style]}>{displayText}</Text>;
}

export function RecipeChangesView({ changes }: { changes: RecipeChanges }) {
  if (changes.length === 0) {
    return <Text preset="meta">変更はありません。</Text>;
  }

  return (
    <View style={styles.sections}>
      {changes.map(({ section, rows }) => (
        <View key={section} style={styles.section}>
          <Text preset="subheading">{CHANGE_SECTION_LABEL[section]}</Text>
          {rows.map((row, rowIndex) => {
            const rowSubjectLabel = subjectLabel(row.subject);
            return (
              <Card key={rowIndex} style={styles.row}>
                <Badge label={DIFF_TYPE_LABEL[row.diff_type]} variant={DIFF_TYPE_BADGE_VARIANT[row.diff_type]} />
                <View style={styles.fields}>
                  {rowSubjectLabel ? <Text preset="bodyStrong">{rowSubjectLabel}</Text> : null}
                  {row.fields.map((field) => {
                    const fromText = formatChangedValue(field.name, field.from);
                    const toText = formatChangedValue(field.name, field.to);
                    const amountNote = gramsChangeNote(field);
                    if (row.diff_type !== "modified") {
                      return (
                        <View key={field.name} style={styles.field}>
                          <Text preset="meta">{diffFieldLabel(section, field.name)}</Text>
                          <DiffFieldValue fieldName={field.name} displayText={row.diff_type === "removed" ? fromText : toText} />
                        </View>
                      );
                    }
                    return (
                      <View key={field.name} style={styles.field}>
                        <Text preset="meta">{diffFieldLabel(section, field.name)}</Text>
                        <View style={styles.change}>
                          <DiffFieldValue fieldName={field.name} displayText={fromText} style={styles.from} />
                          <Text preset="meta" style={styles.fieldValue}>→</Text>
                          <DiffFieldValue fieldName={field.name} displayText={toText} style={styles.to} />
                          {amountNote !== null && <Text preset="metaStrong" style={styles.note}>{amountNote}</Text>}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </Card>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sections: {
    gap: spacing.lg,
  },
  section: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  fields: {
    flex: 1,
    gap: spacing.xs,
  },
  field: {
    gap: spacing.xxs,
  },
  change: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.xs,
  },
  fieldValue: {
    color: colors.onSurface,
  },
  from: {
    color: colors.outline,
    textDecorationLine: "line-through",
  },
  to: {
    fontWeight: "700",
  },
  note: {
    color: colors.mutedForest,
  },
  image: {
    width: 72,
    height: 52,
    borderRadius: radii.inner,
    borderCurve: "continuous",
    backgroundColor: colors.surfaceContainerHigh,
  },
});
