import type { TextStyle } from "react-native";

export const colors = {
  surface: "#fffefb",
  surfaceContainerLowest: "#ffffff",
  surfaceContainerLow: "#f5f3ee",
  surfaceContainer: "#f0eee9",
  surfaceContainerHigh: "#eae8e3",
  outline: "#827472",
  outlineVariant: "#d3c3c0",
  roastedBean: "#3E2723",
  primary: "#271310",
  linenCream: "#F7F5F0",
  dustyRose: "#A67B73",
  mutedForest: "#5E6B5E",
  secondary: "#556255",
  secondaryContainer: "#d3e1d1",
  onSurface: "#1b1c19",
  onSurfaceVariant: "#504442",
  muted: "#6f6260",
  error: "#ba1a1a",
};

// Few sizes far apart, so what matters stands out from what supports it.
export const textStyles = {
  title: { fontSize: 20, fontWeight: "700", color: colors.onSurface },
  heading: { fontSize: 14, fontWeight: "700", color: colors.roastedBean },
  // The title of a panel or sheet, smaller than a page heading.
  panelTitle: { fontSize: 14, fontWeight: "700", color: colors.roastedBean },
  itemTitle: { fontSize: 14, fontWeight: "700", color: colors.onSurface },
  bodyStrong: { fontSize: 12, fontWeight: "700", color: colors.onSurface },
  body: { fontSize: 12, lineHeight: 16, color: colors.onSurface },
  input: { fontSize: 12, color: colors.onSurface },
  metaStrong: { fontSize: 11, fontWeight: "700", color: colors.onSurface },
  meta: { fontSize: 11, color: colors.onSurfaceVariant },
} satisfies Record<string, TextStyle>;

const inputBox = {
  minHeight: 40,
  paddingHorizontal: 12,
  borderRadius: 999,
  borderWidth: 1,
  borderColor: colors.outlineVariant,
  backgroundColor: colors.surfaceContainerLowest,
} satisfies TextStyle;

// Shared looks of form parts; TextField applies them, so screens rarely need these directly.
export const componentStyles = {
  inputBox,
  input: {
    ...inputBox,
    paddingVertical: 8,
    ...textStyles.input,
  },
  multiline: {
    minHeight: 72,
    borderRadius: 20,
    textAlignVertical: "top",
  },
  inputFocused: {
    borderColor: colors.dustyRose,
  },
  inputError: {
    borderColor: colors.error,
  },
} satisfies Record<string, TextStyle>;

export const headerOptions = {
  headerStyle: { backgroundColor: colors.surface },
  headerTintColor: colors.roastedBean,
  headerTitleStyle: { fontSize: 14, fontWeight: "700", color: colors.roastedBean },
  headerTitleAlign: "center",
  headerShadowVisible: false,
} as const;
