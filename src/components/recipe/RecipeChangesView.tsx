import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, iconSize, radii, spacing, textStyles } from "@/theme";
import { formatGramsDelta, formatIngredientAmount } from "@/lib/api-recipe";
import type { ChangedField, ChangeRow, ChangeSection } from "@/lib/api-schema";
import { Card } from "@/components/ui/Card";
import type { IconName } from "@/components/ui/icons";
import { PLACEHOLDER_IMAGE, RemoteImage } from "@/components/ui/RemoteImage";
import { Section } from "@/components/ui/Section";
import { Text } from "@/components/ui/Text";
import { StepNumber } from "./StepNumber";

type DiffType = ChangeRow["diff_type"];

const DIFF_TYPE_LOOK: Record<DiffType, { icon: IconName; label: string; color: string }> = {
  added: { icon: "add", label: "追加", color: colors.mutedForest },
  modified: { icon: "edit", label: "変更", color: colors.outline },
  removed: { icon: "remove", label: "削除", color: colors.error },
};

const INFO_LABEL: Partial<Record<ChangedField["name"], string>> = {
  title: "タイトル",
  description: "説明",
  thumbnail: "写真",
  servings: "人数",
};

function valueOf(field: ChangedField, side: "from" | "to"): string | null {
  if (field.name === "amount") return field[side] && formatIngredientAmount(field[side]);
  if (field.name === "sort_order") return `${field[side] + 1}番目`;
  if (field.name === "servings") return field[side] === null ? null : `${field[side]}人分`;
  return field[side];
}

// The weight next to another unit, as in 大さじ1（15g）.
function weightOf(field: ChangedField, side: "from" | "to") {
  if (field.name !== "amount" || !field[side]?.grams || field[side].unit === "g") return "";
  return `（${field[side].grams}g）`;
}

// "量は同じ" for 大さじ1 → 15g, "−30g" for 150g → 120g.
function gramsChangeNote(field: ChangedField) {
  if (field.name !== "amount" || typeof field.grams_delta !== "number") return null;
  const gramsDifference = Math.abs(field.grams_delta);
  const isOnlyRounded = gramsDifference < 0.5 && gramsDifference <= (field.from?.grams ?? 0) * 0.05;
  return isOnlyRounded ? "量は同じ" : formatGramsDelta(field.grams_delta);
}

function ChangeLine({ diffType, children }: { diffType: DiffType; children: ReactNode }) {
  const { icon, label, color } = DIFF_TYPE_LOOK[diffType];
  return (
    <View style={styles.line}>
      <View style={styles.mark}>
        <MaterialIcons name={icon} size={iconSize.sm} color={color} accessibilityLabel={label} />
      </View>
      {children}
    </View>
  );
}

function ShortChange({ field, diffType, emptyValue = "なし" }: { field: ChangedField; diffType: DiffType; emptyValue?: string }) {
  if (diffType === "added") return `${valueOf(field, "to")}${weightOf(field, "to")}`;
  if (diffType === "removed") return `${valueOf(field, "from")}${weightOf(field, "from")}`;
  const gramsNote = gramsChangeNote(field);
  const sideText = (side: "from" | "to") => `${valueOf(field, side) ?? emptyValue}${gramsNote === null ? weightOf(field, side) : ""}`;
  return (
    <>
      <Text style={styles.old}>{sideText("from")}</Text> → {sideText("to")}
      {gramsNote !== null && <Text style={styles.gramsNote}> {gramsNote}</Text>}
    </>
  );
}

function LongTextChange({ field }: { field: ChangedField }) {
  const [oldText, newText] = [valueOf(field, "from"), valueOf(field, "to")];
  return (
    <>
      {oldText !== null && <Text preset="body" style={styles.old}>{oldText}</Text>}
      {newText !== null && <Text preset="body">{newText}</Text>}
    </>
  );
}

function PhotoChange({ field }: { field: ChangedField }) {
  const [oldPhoto, newPhoto] = [valueOf(field, "from"), valueOf(field, "to")];
  return (
    <View style={styles.photos}>
      {oldPhoto !== null && <RemoteImage uri={oldPhoto} style={[styles.photo, styles.oldPhoto]} placeholder={PLACEHOLDER_IMAGE.recipe} />}
      {oldPhoto !== null && <Text preset="body">→</Text>}
      {newPhoto === null ? <Text preset="body">なし</Text> : <RemoteImage uri={newPhoto} style={styles.photo} placeholder={PLACEHOLDER_IMAGE.recipe} />}
    </View>
  );
}

function InfoLines({ rows }: { rows: ChangeRow[] }) {
  return rows.flatMap((row) =>
    row.fields.map((field) => (
      <ChangeLine key={field.name} diffType={row.diff_type}>
        <Text preset="meta" style={styles.label}>{INFO_LABEL[field.name]}</Text>
        <View style={styles.content}>
          {field.name === "thumbnail" && <PhotoChange field={field} />}
          {field.name === "description" && <LongTextChange field={field} />}
          {(field.name === "title" || field.name === "servings") && (
            <Text preset="body">
              <ShortChange field={field} diffType={row.diff_type} />
            </Text>
          )}
        </View>
      </ChangeLine>
    ))
  );
}

function ToolLines({ rows }: { rows: ChangeRow[] }) {
  return (["added", "removed"] as const).map((diffType) => {
    const toolNames = rows.filter((row) => row.diff_type === diffType).flatMap(({ fields }) => fields.map((field) => valueOf(field, diffType === "added" ? "to" : "from")));
    return (
      toolNames.length > 0 && (
        <ChangeLine key={diffType} diffType={diffType}>
          <Text preset="body" style={[styles.content, diffType === "removed" && styles.old]}>{toolNames.join("・")}</Text>
        </ChangeLine>
      )
    );
  });
}

function IngredientLines({ rows }: { rows: ChangeRow[] }) {
  return rows.map(({ diff_type: diffType, subject, fields }, index) => {
    const isRenamed = fields.some(({ name }) => name === "name");
    return (
      <ChangeLine key={index} diffType={diffType}>
        <Text preset="body" style={[styles.content, diffType === "removed" && styles.old]}>
          {!isRenamed && subject?.kind === "ingredient" && subject.name}
          {fields.map((field, fieldIndex) => (
            <Text key={field.name}>
              {(fieldIndex > 0 || !isRenamed) && " "}
              <ShortChange field={field} diffType={diffType} emptyValue="適量" />
            </Text>
          ))}
        </Text>
      </ChangeLine>
    );
  });
}

function StepLines({ rows }: { rows: ChangeRow[] }) {
  return rows.map(({ diff_type: diffType, subject, fields }, index) => (
    <ChangeLine key={index} diffType={diffType}>
      {subject?.kind === "step" && <StepNumber number={subject.number} />}
      <View style={styles.content}>
        {fields.map((field) => {
          if (field.name === "body") return <LongTextChange key={field.name} field={field} />;
          if (field.name === "image_url") return <PhotoChange key={field.name} field={field} />;
          return (
            <Text key={field.name} preset="body">
              <ShortChange field={field} diffType={diffType} />
            </Text>
          );
        })}
      </View>
    </ChangeLine>
  ));
}

const CHANGE_SECTION_LOOK = {
  info: { title: "レシピ情報", Lines: InfoLines },
  tools: { title: "器具", Lines: ToolLines },
  ingredients: { title: "材料", Lines: IngredientLines },
  steps: { title: "手順", Lines: StepLines },
};

// What changed in a row reads first, then where the row moved to.
function withPlaceLast(row: ChangeRow): ChangeRow {
  return { ...row, fields: row.fields.toSorted((a, b) => Number(a.name === "sort_order") - Number(b.name === "sort_order")) };
}

export function RecipeChangesView({ changes }: { changes: ChangeSection[] }) {
  if (changes.length === 0) return <Text preset="meta">変更はありません。</Text>;
  return (
    <View style={styles.sections}>
      {changes.map(({ section, rows }) => {
        const { title, Lines } = CHANGE_SECTION_LOOK[section];
        return (
          <Section key={section} title={title}>
            <Card style={styles.lines}>
              <Lines rows={rows.map(withPlaceLast)} />
            </Card>
          </Section>
        );
      })}
    </View>
  );
}

// Lines up the first line of text with the mark and the number, which are taller.
const FIRST_LINE_OFFSET = (iconSize.md - textStyles.body.lineHeight) / 2;

const styles = StyleSheet.create({
  sections: {
    gap: spacing.lg,
  },
  lines: {
    gap: spacing.xs,
  },
  line: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  mark: {
    height: iconSize.md,
    justifyContent: "center",
  },
  label: {
    width: 48,
    paddingVertical: FIRST_LINE_OFFSET,
  },
  content: {
    flex: 1,
    gap: spacing.xs,
    paddingVertical: FIRST_LINE_OFFSET,
  },
  old: {
    color: colors.outline,
    textDecorationLine: "line-through",
  },
  gramsNote: {
    color: colors.mutedForest,
  },
  photos: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  photo: {
    width: 96,
    aspectRatio: 4 / 3,
    borderRadius: radii.inner,
    borderCurve: "continuous",
    backgroundColor: colors.surfaceContainerHigh,
  },
  oldPhoto: {
    opacity: 0.5,
  },
});
