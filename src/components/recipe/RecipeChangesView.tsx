import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";
import { PLACEHOLDER_IMAGE, RemoteImage } from "../ui/RemoteImage";
import { Badge, type BadgeTone } from "../ui/Badge";
import { formatGramsDelta, formatIngredientAmount, type ChangedAmount, type ChangedField, type ChangeRow, type RecipeChanges } from "../../lib/api-recipe";

type ChangeSectionKey = RecipeChanges[number]["section"];

const DIFF_TYPE_LABEL: Record<ChangeRow["diff_type"], string> = {
  added: "追加",
  modified: "変更",
  removed: "削除",
};

const DIFF_TYPE_BADGE_TONE: Record<ChangeRow["diff_type"], BadgeTone> = {
  added: "soft",
  modified: "muted",
  removed: "danger",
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

// An amount reads with its unit and, when that is not already g, its weight: "大さじ1（18g）".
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
    if (!displayText) return <Text style={[styles.fieldValue, style]}>なし</Text>;
    return <RemoteImage uri={displayText} style={styles.image} placeholder={PLACEHOLDER_IMAGE.recipe} />;
  }
  return <Text style={[styles.fieldValue, style]}>{displayText}</Text>;
}

function DiffRowView({ row, section }: { row: ChangeRow; section: ChangeSectionKey }) {
  const rowSubjectLabel = subjectLabel(row.subject);

  return (
    <View style={styles.row}>
      <Badge label={DIFF_TYPE_LABEL[row.diff_type]} tone={DIFF_TYPE_BADGE_TONE[row.diff_type]} />
      <View style={styles.fields}>
        {rowSubjectLabel ? <Text style={styles.subject}>{rowSubjectLabel}</Text> : null}
        {row.fields.map((field) => {
          const fromText = formatChangedValue(field.name, field.from);
          const toText = formatChangedValue(field.name, field.to);
          const amountNote = gramsChangeNote(field);
          return (
            <View key={field.name} style={styles.field}>
              <Text style={styles.fieldLabel}>{diffFieldLabel(section, field.name)}</Text>
              {row.diff_type === "modified" ? (
                <View style={styles.change}>
                  <DiffFieldValue fieldName={field.name} displayText={fromText} style={styles.from} />
                  <Text style={styles.fieldValue}>→</Text>
                  <DiffFieldValue fieldName={field.name} displayText={toText} style={styles.to} />
                  {amountNote ? <Text style={styles.note}>{amountNote}</Text> : null}
                </View>
              ) : (
                <DiffFieldValue fieldName={field.name} displayText={row.diff_type === "removed" ? fromText : toText} />
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function RecipeChangesView({ changes }: { changes: RecipeChanges }) {
  if (changes.length === 0) {
    return <Text style={styles.empty}>変更はありません。</Text>;
  }

  return (
    <View style={styles.sections}>
      {changes.map((changedSection) => (
        <View key={changedSection.section} style={styles.section}>
          <Text style={styles.sectionTitle}>{CHANGE_SECTION_LABEL[changedSection.section]}</Text>
          {changedSection.rows.map((row, rowIndex) => (
            <DiffRowView key={rowIndex} row={row} section={changedSection.section} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sections: {
    gap: 16,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  empty: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  row: {
    flexDirection: "row",
    gap: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainerLow,
  },
  fields: {
    flex: 1,
    gap: 6,
  },
  field: {
    gap: 2,
  },
  subject: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onSurface,
  },
  fieldLabel: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  change: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  fieldValue: {
    fontSize: 13,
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
    fontSize: 12,
    fontWeight: "700",
    color: colors.mutedForest,
  },
  image: {
    width: 72,
    height: 54,
    borderRadius: 6,
    backgroundColor: colors.surfaceContainerHigh,
  },
});
