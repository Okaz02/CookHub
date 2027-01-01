import { StyleSheet, View } from "react-native";
import { colors, radii, spacing } from "@/theme";
import { Text } from "@/components/ui/Text";
import { PLACEHOLDER_IMAGE, RemoteImage } from "@/components/ui/RemoteImage";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { formatGramsDelta, formatIngredientAmount } from "@/lib/api-recipe";
import type { ChangedAmount, ChangedField, ChangeRow, ChangeSection } from "@/lib/api-schema";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";

type ChangeSectionKey = ChangeSection["section"];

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
  tools: "器具",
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
  image_url: "写真",
  sort_order: "順番",
};

function DiffFieldLabel({ section, fieldName }: { section: ChangeSectionKey; fieldName: string }) {
  const isNamedByHeading = section === "tools" || fieldName === "body";
  return isNamedByHeading ? null : <Text preset="meta">{DIFF_FIELD_LABEL[fieldName] ?? fieldName}</Text>;
}

const IMAGE_DIFF_FIELDS = new Set(["thumbnail", "image_url"]);

function formatChangedAmount(changedAmount: ChangedAmount | null) {
  if (!changedAmount) return "";
  const amountText = formatIngredientAmount(changedAmount);
  return changedAmount.grams !== null && changedAmount.unit !== "g" ? `${amountText}（${changedAmount.grams}g）` : amountText;
}

function formatChangedValue(field: ChangedField, side: "from" | "to") {
  if (field.name === "amount") return formatChangedAmount(field[side]);
  if (field.name === "sort_order") return `${field[side] + 1}番目`;
  if (field[side] === null) return "";
  return field.name === "servings" ? `${field[side]}人分` : field[side];
}

// "量は同じ" for 大さじ1 → 15g, "−30g" for 150g → 120g.
function gramsChangeNote(field: ChangedField) {
  if (field.name !== "amount" || typeof field.grams_delta !== "number") return null;
  const gramsDifference = Math.abs(field.grams_delta);
  const isOnlyRounded = gramsDifference < 0.5 && gramsDifference <= (field.from?.grams ?? 0) * 0.05;
  return isOnlyRounded ? "量は同じ" : formatGramsDelta(field.grams_delta);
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

export function RecipeChangesView({ changes }: { changes: ChangeSection[] }) {
  if (changes.length === 0) {
    return <Text preset="meta">変更はありません。</Text>;
  }

  return (
    <View style={styles.sections}>
      {changes.map(({ section, rows }) => (
        <Section key={section} title={CHANGE_SECTION_LABEL[section]}>
          {rows.map((row, rowIndex) => {
            const rowSubjectLabel = subjectLabel(row.subject);
            return (
              <Card key={rowIndex} style={styles.row}>
                <Badge label={DIFF_TYPE_LABEL[row.diff_type]} variant={DIFF_TYPE_BADGE_VARIANT[row.diff_type]} />
                <View style={styles.fields}>
                  {rowSubjectLabel ? <Text preset="body">{rowSubjectLabel}</Text> : null}
                  {row.fields.map((field) => {
                    const fromText = formatChangedValue(field, "from");
                    const toText = formatChangedValue(field, "to");
                    const amountNote = gramsChangeNote(field);
                    if (row.diff_type !== "modified") {
                      return (
                        <View key={field.name} style={styles.field}>
                          <DiffFieldLabel section={section} fieldName={field.name} />
                          <DiffFieldValue fieldName={field.name} displayText={row.diff_type === "removed" ? fromText : toText} />
                        </View>
                      );
                    }
                    return (
                      <View key={field.name} style={styles.field}>
                        <DiffFieldLabel section={section} fieldName={field.name} />
                        <View style={styles.change}>
                          <DiffFieldValue fieldName={field.name} displayText={fromText} style={styles.from} />
                          <Text preset="meta" style={styles.fieldValue}>→</Text>
                          <DiffFieldValue fieldName={field.name} displayText={toText} />
                          {amountNote !== null && <Text preset="meta" style={styles.note}>{amountNote}</Text>}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </Card>
            );
          })}
        </Section>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sections: {
    gap: spacing.lg,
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
