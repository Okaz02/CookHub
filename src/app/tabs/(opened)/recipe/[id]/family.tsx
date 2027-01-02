import { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { colors, iconSize, spacing, textStyles } from "@/theme";
import { Text } from "@/components/ui/Text";
import { useAuth } from "@/context/AuthContext";
import { fetchRecipeFamilyTree, layoutFamilyTree, VARIANT_LABEL } from "@/lib/api-recipe";
import type { Variant } from "@/lib/api-schema";
import { useFocusedRequest } from "@/hooks/useFocusedRequest";
import { MetaWithLikes } from "@/components/recipe/RecipeList";
import { IconLabel } from "@/components/ui/IconLabel";
import { IconButton } from "@/components/ui/IconButton";
import { InfoButton } from "@/components/ui/InfoButton";
import type { IconName } from "@/components/ui/icons";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";

const CARD_WIDTH = 164;
const CARD_HEIGHT = 84;
const COLUMN_GAP = 14;
const ROW_GAP = 44;
const CANVAS_PADDING = 20;
const LINE_THICKNESS = 2;
const COLUMN_WIDTH = CARD_WIDTH + COLUMN_GAP;
const ROW_HEIGHT = CARD_HEIGHT + ROW_GAP;
const MIN_SCALE = 0.2;
const MAX_SCALE = 1.5;
const ZOOM_STEP = 1.25;

const VARIANT_ICON: Record<Variant, IconName> = {
  original: "restaurant",
  arrange: "fork-right",
  port: "swap-horiz",
};

function cardLeft(column: number) {
  return CANVAS_PADDING + column * COLUMN_WIDTH;
}

function cardCenter(column: number) {
  return cardLeft(column) + CARD_WIDTH / 2;
}

function cardTop(depth: number) {
  return CANVAS_PADDING + depth * ROW_HEIGHT;
}

function lineBetween([startX, startY]: [number, number], [endX, endY]: [number, number]) {
  return {
    left: startX - LINE_THICKNESS / 2,
    top: startY - LINE_THICKNESS / 2,
    width: endX - startX + LINE_THICKNESS,
    height: endY - startY + LINE_THICKNESS,
  };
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

  const fetchFamilyTreeOfRecipe = useCallback(() => fetchRecipeFamilyTree(recipeId, accessToken), [recipeId, accessToken]);
  const { data: familyTree, isLoading } = useFocusedRequest(fetchFamilyTreeOfRecipe, "家系図を読み込めませんでした。");
  const treeLayout = useMemo(() => layoutFamilyTree(familyTree?.nodes ?? []), [familyTree]);
  const linkLines = useMemo(() => {
    const layoutNodeById = new Map(treeLayout.nodes.map((layoutNode) => [layoutNode.node.id, layoutNode]));
    return treeLayout.links.flatMap(({ parentId, childIds }) => {
      const parentLayoutNode = layoutNodeById.get(parentId)!;
      const parentCenter = cardCenter(parentLayoutNode.column);
      const childCenters = childIds.map((childId) => cardCenter(layoutNodeById.get(childId)!.column));
      const sideChildCenters = childCenters.filter((childCenter) => childCenter !== parentCenter);
      const parentBottom = cardTop(parentLayoutNode.depth) + CARD_HEIGHT;
      const branchY = parentBottom + ROW_GAP / 2;
      const childTop = parentBottom + ROW_GAP;
      const parentLine = lineBetween([parentCenter, parentBottom], [parentCenter, childCenters.includes(parentCenter) ? childTop : branchY]);
      if (sideChildCenters.length === 0) return [parentLine];
      return [
        parentLine,
        lineBetween([Math.min(parentCenter, ...sideChildCenters), branchY], [Math.max(parentCenter, ...sideChildCenters), branchY]),
        ...sideChildCenters.map((childCenter) => lineBetween([childCenter, branchY], [childCenter, childTop])),
      ];
    });
  }, [treeLayout]);

  const canvasWidth = CANVAS_PADDING * 2 + Math.max(treeLayout.columnCount, 1) * COLUMN_WIDTH - COLUMN_GAP;
  const canvasHeight = CANVAS_PADDING * 2 + Math.max(treeLayout.depthCount, 1) * ROW_HEIGHT - ROW_GAP;
  const fitScale =
    viewportSize.width > 0 ? clampScale(Math.min(1, viewportSize.width / canvasWidth, viewportSize.height / canvasHeight)) : 1;
  const scale = zoomScale === "fit" ? fitScale : zoomScale;

  if (isLoading) return <LoadingScreen />;

  return (
    <Screen preset="fixed">
      <Stack.Screen options={{ title: "家系図" }} />

      {familyTree !== null && (
        <View style={styles.header}>
          <View style={styles.count}>
            <Text preset="meta">{treeLayout.nodes.length}件のレシピ</Text>
            {familyTree.truncated && <InfoButton about="表示しているレシピ">派生が多いため、一部のみ表示しています。</InfoButton>}
          </View>
          <View style={styles.toolbar}>
            <View style={styles.legend}>
              <IconLabel icon={VARIANT_ICON.original} label={VARIANT_LABEL.original} />
              <IconLabel icon={VARIANT_ICON.arrange} label={VARIANT_LABEL.arrange} />
              <IconLabel icon={VARIANT_ICON.port} label={VARIANT_LABEL.port} />
            </View>
            <View style={styles.zoomControls}>
              <IconButton icon="zoom-out" label="縮小" onPress={() => setZoomScale(clampScale(scale / ZOOM_STEP))} />
              <IconButton icon="fit-screen" label="全体を表示" onPress={() => setZoomScale("fit")} />
              <IconButton icon="zoom-in" label="拡大" onPress={() => setZoomScale(clampScale(scale * ZOOM_STEP))} />
            </View>
          </View>
        </View>
      )}

      <View style={styles.viewport} onLayout={(layoutEvent) => setViewportSize(layoutEvent.nativeEvent.layout)}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <ScrollView horizontal contentContainerStyle={styles.scrollContent}>
            <View style={{ width: canvasWidth * scale, height: canvasHeight * scale }}>
              <View style={{ width: canvasWidth, height: canvasHeight, transform: [{ scale }], transformOrigin: "top left" }}>
                {linkLines.map((linkLine, lineIndex) => (
                  <View key={lineIndex} style={[styles.linkLine, linkLine]} />
                ))}

                {treeLayout.nodes.map(({ node, depth, column }) => {
                  const isCurrent = node.id === familyTree?.current_id;
                  return (
                    <Card
                      key={node.id}
                      variant={isCurrent ? "inverse" : "default"}
                      onPress={() => router.push(`/tabs/recipe/${node.id}`)}
                      style={[styles.card, { left: cardLeft(column), top: cardTop(depth) }]}
                    >
                      <View style={styles.cardContent}>
                        <MaterialIcons
                          name={VARIANT_ICON[node.variant]}
                          size={iconSize.sm}
                          color={isCurrent ? colors.linenCream : colors.mutedForest}
                          accessibilityLabel={isCurrent ? `いま見ているレシピ、${VARIANT_LABEL[node.variant]}` : VARIANT_LABEL[node.variant]}
                        />
                        <View style={styles.cardText}>
                          <Text preset="body" style={isCurrent && styles.cardTitleCurrent} numberOfLines={2}>
                            {node.title}
                          </Text>
                          <MetaWithLikes likes={node.stars_count} variant={isCurrent ? "inverse" : "quiet"} numberOfLines={1}>
                            {node.owner.username}
                          </MetaWithLikes>
                        </View>
                      </View>
                    </Card>
                  );
                })}
              </View>
            </View>
          </ScrollView>
        </ScrollView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  count: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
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
  linkLine: {
    position: "absolute",
    backgroundColor: colors.outline,
  },
  card: {
    position: "absolute",
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  },
  cardContent: {
    flexDirection: "row",
    gap: spacing.xs,
    marginVertical: "auto",
  },
  cardText: {
    flex: 1,
    gap: spacing.xxs,
    paddingTop: (iconSize.sm - textStyles.body.lineHeight) / 2,
  },
  cardTitleCurrent: {
    color: colors.linenCream,
  },
});
