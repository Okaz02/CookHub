import { Fragment, useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../../theme";
import { useAuth } from "../../../../context/AuthContext";
import { fetchRecipeFamilyTree, layoutFamilyTree, VARIANT_LABEL, type FamilyNode } from "../../../../lib/api-recipe";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { LegendItem } from "../../../../components/ui/LegendItem";
import { IconButton } from "../../../../components/ui/IconButton";
import type { IconName } from "../../../../components/ui/icons";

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
  const { token } = useAuth();
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [zoomScale, setZoomScale] = useState<number | "fit">("fit");

  const fetchFamilyTreeOfRecipe = useCallback(() => fetchRecipeFamilyTree(recipeId, token).then((apiResponse) => apiResponse.data), [recipeId, token]);
  const { data: familyTree, error: loadError, isLoading } = useFocusedRequest(fetchFamilyTreeOfRecipe);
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
      <View style={styles.centered}>
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "家系図" }} />
      {loadError ? <Text style={styles.errorText}>家系図の取得に失敗しました。</Text> : null}

      {treeLayout.nodes.length > 0 ? (
        <View style={styles.header}>
          <Text style={styles.summary}>
            {treeLayout.nodes.length}件のレシピ
            {familyTree?.truncated ? "\n派生が多いため、一部のみ表示しています。" : ""}
          </Text>
          <View style={styles.toolbar}>
            <View style={styles.legend}>
              <LegendItem icon="restaurant" label={VARIANT_LABEL.original} />
              <LegendItem icon="fork-right" label={VARIANT_LABEL.arrange} />
              <LegendItem icon="swap-horiz" label={VARIANT_LABEL.port} />
            </View>
            <View style={styles.zoomControls}>
              <IconButton icon="zoom-out" label="縮小" size={34} onPress={() => setZoomScale(clampScale(scale / ZOOM_STEP))} />
              <IconButton
                icon="fit-screen"
                label="全体を表示"
                size={34}
                variant={zoomScale === "fit" ? "filled" : "outlined"}
                onPress={() => setZoomScale("fit")}
              />
              <IconButton icon="zoom-in" label="拡大" size={34} onPress={() => setZoomScale(clampScale(scale * ZOOM_STEP))} />
            </View>
          </View>
        </View>
      ) : loadError ? null : (
        <Text style={styles.emptyText}>表示できるレシピがありません。</Text>
      )}

      <View style={styles.viewport} onLayout={onViewportLayout}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <ScrollView horizontal contentContainerStyle={styles.scrollContent}>
            <View style={{ width: canvasWidth * scale, height: canvasHeight * scale }}>
              <View style={{ width: canvasWidth, height: canvasHeight, transform: [{ scale }], transformOrigin: "top left" }}>
                {treeLayout.links.map((link) => {
                  const parentLayoutNode = layoutNodeById.get(link.parentId)!;
                  const parentCenter = cardLeft(parentLayoutNode.column) + CARD_WIDTH / 2;
                  const parentBottom = cardTop(parentLayoutNode.depth) + CARD_HEIGHT;
                  const branchY = parentBottom + ROW_GAP / 2;
                  const childCenters = link.childIds.map((childId) => cardLeft(layoutNodeById.get(childId)!.column) + CARD_WIDTH / 2);
                  const branchLeft = Math.min(parentCenter, ...childCenters);
                  const branchRight = Math.max(parentCenter, ...childCenters);
                  const childTop = cardTop(parentLayoutNode.depth + 1);

                  return (
                    <Fragment key={`link-${link.parentId}`}>
                      <View
                        style={[styles.line, { left: parentCenter - LINE_THICKNESS / 2, top: parentBottom, width: LINE_THICKNESS, height: branchY - parentBottom }]}
                      />
                      {branchRight > branchLeft ? (
                        <View
                          style={[
                            styles.line,
                            { left: branchLeft - LINE_THICKNESS / 2, top: branchY - LINE_THICKNESS / 2, width: branchRight - branchLeft + LINE_THICKNESS, height: LINE_THICKNESS },
                          ]}
                        />
                      ) : null}
                      {childCenters.map((childCenter, index) => (
                        <View
                          key={link.childIds[index]}
                          style={[styles.line, { left: childCenter - LINE_THICKNESS / 2, top: branchY, width: LINE_THICKNESS, height: childTop - branchY }]}
                        />
                      ))}
                    </Fragment>
                  );
                })}

                {treeLayout.nodes.map(({ node, depth, column }) => {
                  const isCurrent = node.id === currentRecipeId;
                  return (
                    <Pressable
                      key={node.id}
                      style={[styles.card, { left: cardLeft(column), top: cardTop(depth) }, isCurrent && styles.cardCurrent]}
                      onPress={() => router.push(`/tabs/recipe/${node.id}`)}
                    >
                      <View style={styles.cardHeader}>
                        <MaterialIcons name={variantIcon(node)} size={14} color={isCurrent ? colors.linenCream : colors.mutedForest} />
                        <Text style={[styles.cardKind, isCurrent && styles.cardTextCurrent]} numberOfLines={1}>
                          {isCurrent ? "いま見ているレシピ" : VARIANT_LABEL[node.variant]}
                        </Text>
                      </View>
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
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.surface,
  },
  errorText: {
    color: colors.error,
    textAlign: "center",
    padding: 12,
  },
  emptyText: {
    textAlign: "center",
    color: colors.onSurfaceVariant,
    padding: 24,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  summary: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    flex: 1,
  },
  zoomControls: {
    flexDirection: "row",
    gap: 6,
  },
  viewport: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  line: {
    position: "absolute",
    backgroundColor: colors.outline,
    borderRadius: LINE_THICKNESS / 2,
  },
  card: {
    position: "absolute",
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    gap: 2,
  },
  cardCurrent: {
    borderColor: colors.roastedBean,
    backgroundColor: colors.roastedBean,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  cardKind: {
    flex: 1,
    fontSize: 10,
    color: colors.mutedForest,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.onSurface,
  },
  cardMeta: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
  },
  cardTextCurrent: {
    color: colors.linenCream,
  },
});
