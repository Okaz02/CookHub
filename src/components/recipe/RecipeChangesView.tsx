import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";
import { PLACEHOLDER, RemoteImage } from "../ui/RemoteImage";
import { Badge, type BadgeTone } from "../ui/Chip";
import { formatGramsDelta, formatIngredientAmount, type DiffRow, type RecipeChanges } from "../../lib/api-recipe";

const DIFF_LABEL: Record<DiffRow["diff_type"], string> = {
  added: "追加",
  modified: "変更",
  removed: "削除",
};

const DIFF_TONE: Record<DiffRow["diff_type"], BadgeTone> = {
  added: "soft",
  modified: "muted",
  removed: "danger",
};

const SECTION_LABEL: Record<keyof RecipeChanges, string> = {
  info: "レシピ情報",
  tools: "作る環境",
  ingredients: "材料",
  steps: "手順",
};

const FIELD_LABEL: Record<string, string> = {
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
const HIDDEN_FIELDS = new Set(["line_id", "kind", "unit", "grams"]);
const KIND_LABEL: Record<string, string> = { heat: "熱源", tool: "調理器具" };

function fieldLabel(row: DiffRow, field: string) {
  const kind = row.to_kind ?? row.from_kind;
  if (field === "name" && typeof kind === "string") return KIND_LABEL[kind] ?? field;
  return FIELD_LABEL[field] ?? field;
}

const IMAGE_FIELDS = new Set(["thumbnail", "image_url"]);

function formatValue(field: string, value: unknown) {
  if (value === null || value === undefined) return "";
  if (field === "sort_order" && typeof value === "number") return `${value + 1}番目`;
  if (field === "servings") return `${value}人分`;
  return String(value);
}

type Side = "from" | "to";

// An amount reads with its unit and, when that is not already g, its weight: "大さじ1（18g）".
function sideText(row: DiffRow, field: string, side: Side) {
  const value = row[`${side}_${field}`];
  if (field !== "amount") return formatValue(field, value);
  const unit = (row[`${side}_unit`] as string | null) ?? null;
  const text = formatIngredientAmount({ amount: value as number | string | null, unit });
  const grams = row[`${side}_grams`];
  return typeof grams === "number" && unit !== "g" ? `${text}（${grams}g）` : text;
}

// "量は同じ" for 大さじ1 → 15g, "−30g" for 150g → 120g.
function gramsNote(row: DiffRow) {
  const from = row.from_grams;
  const to = row.to_grams;
  if (typeof from !== "number" || typeof to !== "number") return null;
  return Math.abs(to - from) < 0.5 ? "量は同じ" : formatGramsDelta(to - from);
}

function Value({ field, value, style }: { field: string; value: string; style?: object }) {
  if (IMAGE_FIELDS.has(field)) {
    if (!value) return <Text style={[styles.fieldValue, style]}>なし</Text>;
    return <RemoteImage uri={value} style={styles.image} placeholder={PLACEHOLDER.recipe} />;
  }
  return <Text style={[styles.fieldValue, style]}>{value}</Text>;
}

function rowSubject(section: keyof RecipeChanges, row: DiffRow): string | null {
  if (row.diff_type !== "modified") return null;
  if (section === "ingredients") return String(row.to_name ?? row.from_name ?? "");
  if (section === "steps") return `手順${Number(row.to_sort_order ?? row.from_sort_order) + 1}`;
  return null;
}

function DiffRowView({ row, section }: { row: DiffRow; section: keyof RecipeChanges }) {
  const subject = rowSubject(section, row);
  const fields = Object.keys(row)
    .filter((key) => key.startsWith("to_"))
    .map((key) => key.slice(3))
    .filter((field) => !HIDDEN_FIELDS.has(field))
    .filter((field) => {
      const from = sideText(row, field, "from");
      const to = sideText(row, field, "to");
      if (row.diff_type === "modified") return from !== to;
      return field !== "sort_order" && (row.diff_type === "removed" ? from : to) !== "";
    });

  return (
    <View style={styles.row}>
      <Badge label={DIFF_LABEL[row.diff_type]} tone={DIFF_TONE[row.diff_type]} />
      <View style={styles.fields}>
        {subject ? <Text style={styles.subject}>{subject}</Text> : null}
        {fields.map((field) => {
          const from = sideText(row, field, "from");
          const to = sideText(row, field, "to");
          const note = field === "amount" && row.diff_type === "modified" ? gramsNote(row) : null;
          return (
            <View key={field} style={styles.field}>
              <Text style={styles.fieldLabel}>{fieldLabel(row, field)}</Text>
              {row.diff_type === "modified" ? (
                <View style={styles.change}>
                  <Value field={field} value={from} style={styles.from} />
                  <Text style={styles.fieldValue}>→</Text>
                  <Value field={field} value={to} style={styles.to} />
                  {note ? <Text style={styles.note}>{note}</Text> : null}
                </View>
              ) : (
                <Value field={field} value={row.diff_type === "removed" ? from : to} />
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function hasRecipeChanges(changes: RecipeChanges | null | undefined) {
  return !!changes && Object.values(changes).some((rows) => rows.length > 0);
}

export function RecipeChangesView({ changes }: { changes: RecipeChanges }) {
  const sections = (Object.keys(SECTION_LABEL) as (keyof RecipeChanges)[])
    .map((key) => ({ key, rows: changes[key] ?? [] }))
    .filter((section) => section.rows.length > 0);

  if (sections.length === 0) {
    return <Text style={styles.empty}>変更はありません。</Text>;
  }

  return (
    <View style={styles.sections}>
      {sections.map((section) => (
        <View key={section.key} style={styles.section}>
          <Text style={styles.sectionTitle}>{SECTION_LABEL[section.key]}</Text>
          {section.rows.map((row, index) => (
            <DiffRowView key={index} row={row} section={section.key} />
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
