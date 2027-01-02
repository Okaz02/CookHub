import { Platform, type TextStyle, type ViewStyle } from "react-native";

export const colors = {
  surface: "#fffefb",
  surfaceContainerLowest: "#ffffff",
  surfaceContainerLow: "#f5f3ee",
  surfaceContainerHigh: "#eae8e3",
  outline: "#827472",
  outlineVariant: "#d3c3c0",
  roastedBean: "#3E2723",
  linenCream: "#F7F5F0",
  dustyRose: "#A67B73",
  mutedForest: "#5E6B5E",
  secondaryContainer: "#d3e1d1",
  onSurface: "#1b1c19",
  onSurfaceVariant: "#504442",
  error: "#ba1a1a",
  errorContainer: "#f5d5d0",
  pressedTint: "#3E272329",
  badgeOnImage: "#3E2723BF",
  menuScrim: "#00000014",
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  xxxxl: 40,
};

export const radii = {
  pill: 999,
  inner: 20,
  box: 32,
};

export const controlHeight = {
  sm: 32,
  md: 40,
  lg: 48,
};

export const iconSize = {
  sm: 18,
  md: 24,
};

// How wide content may grow on a large window; everything wider is left empty on both sides.
export const contentWidth = {
  narrow: 400,
  reading: 680,
};

const minTouchSize = Platform.select({ android: 48, default: 44 });

export function hitSlopFor(height: number) {
  return Math.max(0, (minTouchSize - height) / 2);
}

export const shadows = {
  raised: "0 4px 12px rgba(0, 0, 0, 0.10)",
};

export const disabledStyle = { opacity: 0.5 } satisfies ViewStyle;

export const pressedStyles = {
  dim: { opacity: 0.7 },
  highlight: { backgroundColor: colors.pressedTint },
  // Drawn inside a button, it reaches past it to the rounded frame around, which cuts it off at its own edge.
  highlightWholeFrame: { position: "absolute", top: 0, left: 0, right: -1000, bottom: -1000, backgroundColor: colors.pressedTint, pointerEvents: "none" },
} satisfies Record<string, ViewStyle>;

export const fontFamily = "LINESeedJP-Regular";

// Few sizes far apart, so what matters stands out from what supports it.
export const textStyles = {
  title: { fontFamily, fontSize: 20, lineHeight: 28, color: colors.onSurface },
  heading: { fontFamily, fontSize: 14, lineHeight: 20, color: colors.roastedBean },
  itemTitle: { fontFamily, fontSize: 14, lineHeight: 20, color: colors.onSurface },
  body: { fontFamily, fontSize: 12, lineHeight: 16, color: colors.onSurface },
  input: { fontFamily, fontSize: 12, color: colors.onSurface },
  meta: { fontFamily, fontSize: 11, lineHeight: 16, color: colors.onSurfaceVariant },
} satisfies Record<string, TextStyle>;

export const componentStyles = {
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    minHeight: controlHeight.md,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  // Lies inside the page's side padding.
  readingColumn: {
    width: "100%",
    maxWidth: contentWidth.reading,
    alignSelf: "center",
  },
  // Adds that padding itself, so what it holds is as wide as a readingColumn.
  readingPage: {
    width: "100%",
    maxWidth: contentWidth.reading + spacing.xl * 2,
    alignSelf: "center",
    paddingHorizontal: spacing.xl,
  },
} satisfies Record<string, TextStyle>;

export const headerOptions = {
  headerStyle: { backgroundColor: colors.surface },
  headerTintColor: colors.roastedBean,
  headerTitleStyle: { ...textStyles.heading, fontWeight: "400" },
  headerBackTitleStyle: { fontFamily },
  headerTitleAlign: "center",
  headerShadowVisible: false,
} as const;
