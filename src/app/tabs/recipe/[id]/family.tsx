import { useCallback, useMemo, useState } from "react";
import Svg, { Path } from "react-native-svg";
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { colors, textStyles, radii, spacing } from "../../../../theme";
import { useAuth } from "../../../../context/AuthContext";
import { fetchRecipeFamilyTree, layoutFamilyTree, VARIANT_LABEL, type FamilyNode } from "../../../../lib/api-recipe";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { IconLabel } from "../../../../components/ui/IconLabel";
import { IconButton } from "../../../../components/ui/IconButton";
import type { IconName } from "../../../../components/ui/icons";
import { LoadingScreen } from "../../../../components/ui/LoadingScreen";

const CARD_WIDTH = 148;
const CARD_HEIGHT = 96;
const COLUMN_GAP = 14;
const ROW_GAP = 44;
const CANVAS_PADDING = 20;
const LINE_THICKNESS = 2;
const COLUMN_WIDTH = CARD_WIDTH + COLUMN_GAP;
const ROW_HEIGHT = CARD_HEIGHT + ROW_GAP;
const MIN_SCALE = 0.2;
const MAX_SCALE = 1.5;
const ZOOM_STEP = 1.25;

function variantIcon(node: FamilyNode): IconName {
  if (node.variant === "original") return "restaurant";
  return node.variant === "port" ? "swap-horiz" : "fork-right";
}

function cardLeft(column: number) {
  return CANVAS_PADDING + column * COLUMN_WIDTH;
}

function cardTop(depth: number) {
  return CANVAS_PADDING + depth * ROW_HEIGHT;
}

function clampScale(scale: number) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

export default function RecipeFamily() {
  const { id: recipeId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { accessToken } = useAuth();
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [zoomScale, setZoomScale] = useState<number | "fit">("fit");

  const fetchFamilyTreeOfRecipe = useCallback(() => fetchRecipeFamilyTree(recipeId, accessToken).then((apiResponse) => apiResponse.data), [recipeId, accessToken]);
  const { data: familyTree, isLoading } = useFocusedRequest(fetchFamilyTreeOfRecipe, "家系図を読み込めませんでした。");
  const currentRecipeId = familyTree?.current_id ?? null;
  const treeLayout = useMemo(() => layoutFamilyTree(familyTree?.nodes ?? []), [familyTree]);
  const layoutNodeById = useMemo(() => new Map(treeLayout.nodes.map((layoutNode) => [layoutNode.node.id, layoutNode])), [treeLayout]);

  const canvasWidth = CANVAS_PADDING * 2 + Math.max(treeLayout.columnCount, 1) * COLUMN_WIDTH - COLUMN_GAP;
  const canvasHeight = CANVAS_PADDING * 2 + Math.max(treeLayout.depthCount, 1) * ROW_HEIGHT - ROW_GAP;
  const fitScale =
    viewportSize.width > 0 ? clampScale(Math.min(1, viewportSize.width / canvasWidth, viewportSize.height / canvasHeight)) : 1;
  const scale = zoomScale === "fit" ? fitScale : zoomScale;

  function onViewportLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setViewportSize({ width, height });
  }

  if (isLoading && !familyTree) {
    return (
      <LoadingScreen />
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "家系図" }} />

      {treeLayout.nodes.length > 0 ? (
        <View style={styles.header}>
          <Text style={styles.summary}>
            {treeLayout.nodes.length}件のレシピ
            {familyTree?.truncated ? "\n派生が多いため、一部のみ表示しています。" : ""}
          </Text>
          <View style={styles.toolbar}>
            <View style={styles.legend}>
              <IconLabel icon="restaurant" label={VARIANT_LABEL.original} />
              <IconLabel icon="fork-right" label={VARIANT_LABEL.arrange} />
              <IconLabel icon="swap-horiz" label={VARIANT_LABEL.port} />
            </View>
            <View style={styles.zoomControls}>
              <IconButton icon="zoom-out" label="縮小" onPress={() => setZoomScale(clampScale(scale / ZOOM_STEP))} />
              <IconButton icon="fit-screen" label="全体を表示" onPress={() => setZoomScale("fit")} />
              <IconButton icon="zoom-in" label="拡大" onPress={() => setZoomScale(clampScale(scale * ZOOM_STEP))} />
            </View>
          </View>
        </View>
      ) : !familyTree ? null : (
        <Text style={styles.emptyText}>表示できるレシピがありません。</Text>
      )}

      <View style={styles.viewport} onLayout={onViewportLayout}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <ScrollView horizontal contentContainerStyle={styles.scrollContent}>
            <View style={{ width: canvasWidth * scale, height: canvasHeight * scale }}>
              <View style={{ width: canvasWidth, height: canvasHeight, transform: [{ scale }], transformOrigin: "top left" }}>
                {/* Elbow branches: down from the parent, across to each child, down into it. */}
                <Svg width={canvasWidth} height={canvasHeight} style={StyleSheet.absoluteFill}>
                  {treeLayout.links.flatMap((link) => {
                    const parentLayoutNode = layoutNodeById.get(link.parentId)!;
                    const parentCenter = cardLeft(parentLayoutNode.column) + CARD_WIDTH / 2;
                    const parentBottom = cardTop(parentLayoutNode.depth) + CARD_HEIGHT;
                    const branchY = parentBottom + ROW_GAP / 2;
                    const childTop = cardTop(parentLayoutNode.depth + 1);
                    return link.childIds.map((childId) => {
                      const childCenter = cardLeft(layoutNodeById.get(childId)!.column) + CARD_WIDTH / 2;
                      return (
                        <Path
                          key={childId}
                          d={`M ${parentCenter} ${parentBottom} V ${branchY} H ${childCenter} V ${childTop}`}
                          stroke={colors.outline}
                          strokeLinecap="round"
                          strokeWidth={LINE_THICKNESS}
                          fill="none"
                        />
                      );
                    });
                  })}
                </Svg>

                {treeLayout.nodes.map(({ node, depth, column }) => {
                  const isCurrent = node.id === currentRecipeId;
                  return (
                    <Pressable
                      key={node.id}
                      style={[styles.card, { left: cardLeft(column), top: cardTop(depth) }, isCurrent && styles.cardCurrent]}
                      onPress={() => router.push(`/tabs/recipe/${node.id}`)}
                      accessibilityRole="button"
                    >
                      <IconLabel
                        icon={variantIcon(node)}
                        label={isCurrent ? "いま見ているレシピ" : VARIANT_LABEL[node.variant]}
                        iconColor={isCurrent ? colors.linenCream : colors.mutedForest}
                        labelStyle={[styles.cardKind, isCurrent && styles.cardTextCurrent]}
                        numberOfLines={1}
                      />
                      <Text style={[styles.cardTitle, isCurrent && styles.cardTextCurrent]} numberOfLines={2}>
                        {node.title}
                      </Text>
                      <Text style={[styles.cardMeta, isCurrent && styles.cardTextCurrent]} numberOfLines={1}>
                        {node.owner.username} ・ いいね {node.stars_count}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </ScrollView>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  emptyText: {
    textAlign: "center",
    color: colors.onSurfaceVariant,
    padding: spacing.xxl,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  summary: textStyles.meta,
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    flex: 1,
  },
  zoomControls: {
    flexDirection: "row",
    gap: spacing.xs,
  },
  viewport: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    position: "absolute",
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radii.box,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    gap: spacing.xxs,
  },
  cardCurrent: {
    borderColor: colors.roastedBean,
    backgroundColor: colors.roastedBean,
  },
  cardKind: {
    ...textStyles.meta,
    flex: 1,
    color: colors.mutedForest,
  },
  cardTitle: textStyles.metaStrong,
  cardMeta: textStyles.meta,
  cardTextCurrent: {
    color: colors.linenCream,
  },
});
