import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";
import { PLACEHOLDER_IMAGE, RemoteImage } from "../ui/RemoteImage";
import { Badge, type BadgeTone } from "../ui/Chip";
import { formatGramsDelta, formatIngredientAmount, type DiffRow, type RecipeChanges } from "../../lib/api-recipe";

const DIFF_TYPE_LABEL: Record<DiffRow["diff_type"], string> = {
  added: "追加",
  modified: "変更",
  removed: "削除",
};

const DIFF_TYPE_BADGE_TONE: Record<DiffRow["diff_type"], BadgeTone> = {
  added: "soft",
  modified: "muted",
  removed: "danger",
};

const CHANGE_SECTION_LABEL: Record<keyof RecipeChanges, string> = {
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
  unit: "単位",
  body: "手順",
  image_url: "写真",
  sort_order: "順番",
};

// unit and grams read as part of the amount.
const HIDDEN_DIFF_FIELDS = new Set(["line_id", "kind", "unit", "grams"]);

function diffFieldLabel(row: DiffRow, field: string) {
  // Every recipe_tools row is equipment now; older 'heat' rows read the same way.
  if (field === "name" && (row.to_kind ?? row.from_kind) !== undefined) return "器具";
  return DIFF_FIELD_LABEL[field] ?? field;
}

const IMAGE_DIFF_FIELDS = new Set(["thumbnail", "image_url"]);

function formatDiffFieldValue(field: string, fieldValue: unknown) {
  if (fieldValue === null || fieldValue === undefined) return "";
  if (field === "sort_order" && typeof fieldValue === "number") return `${fieldValue + 1}番目`;
  if (field === "servings") return `${fieldValue}人分`;
  return String(fieldValue);
}

type DiffSide = "from" | "to";

// An amount reads with its unit and, when that is not already g, its weight: "大さじ1（18g）".
function diffSideText(row: DiffRow, field: string, side: DiffSide) {
  const rawValue = row[`${side}_${field}`];
  if (field !== "amount") return formatDiffFieldValue(field, rawValue);
  const unit = (row[`${side}_unit`] as string | null) ?? null;
  const amountText = formatIngredientAmount({ amount: rawValue as number | string | null, unit });
  const grams = row[`${side}_grams`];
  return typeof grams === "number" && unit !== "g" ? `${amountText}（${grams}g）` : amountText;
}

// "量は同じ" for 大さじ1 → 15g, "−30g" for 150g → 120g.
function gramsChangeNote(row: DiffRow) {
  const fromGrams = row.from_grams;
  const toGrams = row.to_grams;
  if (typeof fromGrams !== "number" || typeof toGrams !== "number") return null;
  return Math.abs(toGrams - fromGrams) < 0.5 ? "量は同じ" : formatGramsDelta(toGrams - fromGrams);
}

function DiffFieldValue({ field, displayText, style }: { field: string; displayText: string; style?: object }) {
  if (IMAGE_DIFF_FIELDS.has(field)) {
    if (!displayText) return <Text style={[styles.fieldValue, style]}>なし</Text>;
    return <RemoteImage uri={displayText} style={styles.image} placeholder={PLACEHOLDER_IMAGE.recipe} />;
  }
  return <Text style={[styles.fieldValue, style]}>{displayText}</Text>;
}

function modifiedRowSubject(section: keyof RecipeChanges, row: DiffRow): string | null {
  if (row.diff_type !== "modified") return null;
  if (section === "ingredients") return String(row.to_name ?? row.from_name ?? "");
  if (section === "steps") return `手順${Number(row.to_sort_order ?? row.from_sort_order) + 1}`;
  return null;
}

function DiffRowView({ row, section }: { row: DiffRow; section: keyof RecipeChanges }) {
  const subjectLabel = modifiedRowSubject(section, row);
  const visibleFields = Object.keys(row)
    .filter((columnName) => columnName.startsWith("to_"))
    .map((columnName) => columnName.slice(3))
    .filter((field) => !HIDDEN_DIFF_FIELDS.has(field))
    .filter((field) => {
      const fromText = diffSideText(row, field, "from");
      const toText = diffSideText(row, field, "to");
      if (row.diff_type === "modified") return fromText !== toText;
      return field !== "sort_order" && (row.diff_type === "removed" ? fromText : toText) !== "";
    });

  return (
    <View style={styles.row}>
      <Badge label={DIFF_TYPE_LABEL[row.diff_type]} tone={DIFF_TYPE_BADGE_TONE[row.diff_type]} />
      <View style={styles.fields}>
        {subjectLabel ? <Text style={styles.subject}>{subjectLabel}</Text> : null}
        {visibleFields.map((field) => {
          const fromText = diffSideText(row, field, "from");
          const toText = diffSideText(row, field, "to");
          const amountNote = field === "amount" && row.diff_type === "modified" ? gramsChangeNote(row) : null;
          return (
            <View key={field} style={styles.field}>
              <Text style={styles.fieldLabel}>{diffFieldLabel(row, field)}</Text>
              {row.diff_type === "modified" ? (
                <View style={styles.change}>
                  <DiffFieldValue field={field} displayText={fromText} style={styles.from} />
                  <Text style={styles.fieldValue}>→</Text>
                  <DiffFieldValue field={field} displayText={toText} style={styles.to} />
                  {amountNote ? <Text style={styles.note}>{amountNote}</Text> : null}
                </View>
              ) : (
                <DiffFieldValue field={field} displayText={row.diff_type === "removed" ? fromText : toText} />
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function hasRecipeChanges(changes: RecipeChanges | null | undefined) {
  return !!changes && Object.values(changes).some((sectionRows) => sectionRows.length > 0);
}

export function RecipeChangesView({ changes }: { changes: RecipeChanges }) {
  const changedSections = (Object.keys(CHANGE_SECTION_LABEL) as (keyof RecipeChanges)[])
    .map((sectionKey) => ({ key: sectionKey, rows: changes[sectionKey] ?? [] }))
    .filter((section) => section.rows.length > 0);

  if (changedSections.length === 0) {
    return <Text style={styles.empty}>変更はありません。</Text>;
  }

  return (
    <View style={styles.sections}>
      {changedSections.map((section) => (
        <View key={section.key} style={styles.section}>
          <Text style={styles.sectionTitle}>{CHANGE_SECTION_LABEL[section.key]}</Text>
          {section.rows.map((row, rowIndex) => (
            <DiffRowView key={rowIndex} row={row} section={section.key} />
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
