import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";
import { buildCompareSections, isChangedRow, type CompareRow, type RecipeContent } from "../lib/api-recipe";

type Props = {
  before: RecipeContent;
  after: RecipeContent;
  beforeLabel: string;
  afterLabel: string;
};

function CompareSection({ title, rows, showUnchanged }: { title: string; rows: CompareRow[]; showUnchanged: boolean }) {
  const visibleRows = showUnchanged ? rows : rows.filter(isChangedRow);
  if (visibleRows.length === 0 || !rows.some(isChangedRow)) return null;

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {visibleRows.map((row) => {
        const changed = isChangedRow(row);
        return (
          <View key={row.key} style={[styles.row, changed && styles.rowChanged]}>
            <Text style={styles.rowLabel}>{row.label}</Text>
            <View style={styles.columns}>
              <Text style={[styles.cell, changed && row.before !== null && styles.cellBefore]}>
                {row.before ?? "（なし）"}
              </Text>
              <Text style={[styles.cell, changed && row.after !== null && styles.cellAfter]}>
                {row.after ?? "（なし）"}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function RecipeCompare({ before, after, beforeLabel, afterLabel }: Props) {
  const sections = buildCompareSections(before, after);
  const hasChanges = sections.some((section) => section.rows.some(isChangedRow));

  if (!hasChanges) {
    return <Text style={styles.emptyText}>違いはありません。</Text>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.columns}>
        <Text style={[styles.header, styles.headerBefore]}>{beforeLabel}</Text>
        <Text style={[styles.header, styles.headerAfter]}>{afterLabel}</Text>
      </View>
      {sections.map((section) => (
        <CompareSection
          key={section.title}
          title={section.title}
          rows={section.rows}
          showUnchanged={section.showUnchanged}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  emptyText: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: "center",
    paddingVertical: 12,
  },
  header: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
    paddingVertical: 6,
    borderRadius: 8,
  },
  headerBefore: {
    color: colors.error,
    backgroundColor: "rgba(186,26,26,0.08)",
  },
  headerAfter: {
    color: colors.mutedForest,
    backgroundColor: colors.secondaryContainer,
  },
  section: {
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  row: {
    gap: 4,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  rowChanged: {
    borderColor: colors.dustyRose,
  },
  rowLabel: {
    fontSize: 11,
    color: colors.outline,
  },
  columns: {
    flexDirection: "row",
    gap: 8,
  },
  cell: {
    flex: 1,
    fontSize: 12,
    color: colors.onSurface,
  },
  cellBefore: {
    color: colors.error,
    textDecorationLine: "line-through",
  },
  cellAfter: {
    color: colors.mutedForest,
    fontWeight: "600",
  },
});
