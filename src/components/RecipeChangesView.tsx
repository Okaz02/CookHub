import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";
import { RemoteImage } from "./RemoteImage";
import type { DiffRow, RecipeChanges } from "../lib/api-recipe";

const DIFF_LABEL: Record<DiffRow["diff_type"], string> = {
  added: "追加",
  modified: "変更",
  removed: "削除",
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

const HIDDEN_FIELDS = new Set(["line_id", "kind"]);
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

function Value({ field, value, style }: { field: string; value: string; style?: object }) {
  if (IMAGE_FIELDS.has(field)) {
    return <RemoteImage uri={value} style={styles.image} fallback={<Text style={[styles.fieldValue, style]}>なし</Text>} />;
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
      const from = formatValue(field, row[`from_${field}`]);
      const to = formatValue(field, row[`to_${field}`]);
      if (row.diff_type === "modified") return from !== to;
      return field !== "sort_order" && (row.diff_type === "removed" ? from : to) !== "";
    });

  return (
    <View style={styles.row}>
      <View style={[styles.badge, styles[row.diff_type]]}>
        <Text style={styles.badgeText}>{DIFF_LABEL[row.diff_type]}</Text>
      </View>
      <View style={styles.fields}>
        {subject ? <Text style={styles.subject}>{subject}</Text> : null}
        {fields.map((field) => {
          const from = formatValue(field, row[`from_${field}`]);
          const to = formatValue(field, row[`to_${field}`]);
          return (
            <View key={field} style={styles.field}>
              <Text style={styles.fieldLabel}>{fieldLabel(row, field)}</Text>
              {row.diff_type === "modified" ? (
                <View style={styles.change}>
                  <Value field={field} value={from} style={styles.from} />
                  <Text style={styles.fieldValue}>→</Text>
                  <Value field={field} value={to} style={styles.to} />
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
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  added: {
    backgroundColor: colors.secondaryContainer,
  },
  modified: {
    backgroundColor: colors.surfaceContainerHigh,
  },
  removed: {
    backgroundColor: "#f5d5d0",
  },
  badgeText: {
    fontSize: 11,
    color: colors.onSurface,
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
  image: {
    width: 72,
    height: 54,
    borderRadius: 6,
    backgroundColor: colors.surfaceContainerHigh,
  },
});
