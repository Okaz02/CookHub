import { StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import type { CheckIssue } from "../../lib/recipe-check";

// The read-through notes under a line; they never block saving.
export function IssueNotes({ issues }: { issues: CheckIssue[] }) {
  if (issues.length === 0) return null;
  return (
    <View style={styles.notes}>
      {issues.map((issue) => (
        <View key={issue.kind} style={styles.row}>
          <MaterialIcons name="error-outline" size={14} color={colors.onSurfaceVariant} />
          <Text style={styles.text}>{issue.message}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  notes: {
    gap: 2,
    marginTop: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 4,
  },
  text: {
    flex: 1,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
});
