import { StyleSheet } from "react-native";
import { colors } from "../../theme";

// Shared by the parts of the recipe editor, so every field reads the same.
export const formStyles = StyleSheet.create({
  field: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
  },
  hint: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  input: {
    minHeight: 42,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    color: colors.onSurface,
  },
  multiline: {
    minHeight: 72,
    textAlignVertical: "top",
  },
  panel: {
    gap: 10,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
});
