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
  title: { fontSize: 22, fontWeight: "700", color: colors.onSurface },
  heading: { fontSize: 18, fontWeight: "700", color: colors.roastedBean },
  itemTitle: { fontSize: 16, fontWeight: "700", color: colors.onSurface },
  body: { fontSize: 14, lineHeight: 21, color: colors.onSurface },
  meta: { fontSize: 12, color: colors.muted },
} satisfies Record<string, TextStyle>;

export const headerOptions = {
  headerStyle: { backgroundColor: colors.surface },
  headerTintColor: colors.roastedBean,
  headerTitleStyle: { fontSize: 18, fontWeight: "700", color: colors.roastedBean },
  headerTitleAlign: "center",
  headerShadowVisible: false,
} as const;
