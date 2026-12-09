import { StyleSheet } from "react-native";
import { colors, textStyles } from "../../theme";

// Shared by the parts of the recipe editor, so every field reads the same.
export const formStyles = StyleSheet.create({
  field: {
    gap: 8,
  },
  hint: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  sectionTitle: textStyles.panelTitle,
  panel: {
    gap: 10,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
});
