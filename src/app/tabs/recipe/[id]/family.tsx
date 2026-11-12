import { Fragment, useCallback, useMemo, useState, type ComponentProps } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../../theme";
import { useAuth } from "../../../../context/AuthContext";
import { getRecipeFamily, layoutFamilyTree, VARIANT_LABEL, type FamilyNode } from "../../../../lib/api-recipe";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";

const CARD_WIDTH = 148;
const CARD_HEIGHT = 76;
const COLUMN_GAP = 14;
const ROW_GAP = 44;
const PADDING = 20;
const LINE = 2;
const COLUMN_WIDTH = CARD_WIDTH + COLUMN_GAP;
const ROW_HEIGHT = CARD_HEIGHT + ROW_GAP;
const MIN_SCALE = 0.2;
const MAX_SCALE = 1.5;
const ZOOM_STEP = 1.25;

type IconName = ComponentProps<typeof MaterialIcons>["name"];

function variantIcon(node: FamilyNode): IconName {
  if (node.variant === "original") return "restaurant";
  return node.variant === "port" ? "swap-horiz" : "fork-right";
}

function cardLeft(x: number) {
  return PADDING + x * COLUMN_WIDTH;
}

function cardTop(depth: number) {
  return PADDING + depth * ROW_HEIGHT;
}

function clampScale(scale: number) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

export default function RecipeFamily() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipeId = Number(id);
  const router = useRouter();
  const { token } = useAuth();
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState<number | "fit">("fit");

  const fetchFamily = useCallback(() => getRecipeFamily(recipeId, token).then((res) => res.data), [recipeId, token]);
  const { data, error, isLoading } = useFocusedRequest(fetchFamily);
  const currentId = data?.current_id ?? null;
  const layout = useMemo(() => layoutFamilyTree(data?.nodes ?? []), [data]);
  const positionById = useMemo(() => new Map(layout.nodes.map((item) => [item.node.id, item])), [layout]);

  const canvasWidth = PADDING * 2 + Math.max(layout.columns, 1) * COLUMN_WIDTH - COLUMN_GAP;
  const canvasHeight = PADDING * 2 + Math.max(layout.depthCount, 1) * ROW_HEIGHT - ROW_GAP;
  const fitScale =
    viewport.width > 0 ? clampScale(Math.min(1, viewport.width / canvasWidth, viewport.height / canvasHeight)) : 1;
  const scale = zoom === "fit" ? fitScale : zoom;

  function onViewportLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setViewport({ width, height });
  }

  if (isLoading && !data) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "家系図" }} />
      {error ? <Text style={styles.errorText}>家系図の取得に失敗しました。</Text> : null}

      {layout.nodes.length > 0 ? (
        <View style={styles.header}>
          <Text style={styles.summary}>
            このレシピの一族: {layout.nodes.length} 件（派生 {Math.max(layout.nodes.length - 1, 0)} 件）
            {data?.truncated ? "\n派生が多いため、一部のみ表示しています。" : ""}
          </Text>
          <View style={styles.toolbar}>
            <View style={styles.legend}>
              <LegendItem icon="restaurant" label={VARIANT_LABEL.original} />
              <LegendItem icon="fork-right" label={VARIANT_LABEL.arrange} />
              <LegendItem icon="swap-horiz" label={VARIANT_LABEL.port} />
            </View>
            <View style={styles.zoomControls}>
              <Pressable style={styles.zoomButton} onPress={() => setZoom(clampScale(scale / ZOOM_STEP))}>
                <MaterialIcons name="zoom-out" size={18} color={colors.roastedBean} />
              </Pressable>
              <Pressable
                style={[styles.zoomButton, zoom === "fit" && styles.zoomButtonActive]}
                onPress={() => setZoom("fit")}
              >
                <MaterialIcons name="fit-screen" size={18} color={zoom === "fit" ? colors.linenCream : colors.roastedBean} />
              </Pressable>
              <Pressable style={styles.zoomButton} onPress={() => setZoom(clampScale(scale * ZOOM_STEP))}>
                <MaterialIcons name="zoom-in" size={18} color={colors.roastedBean} />
              </Pressable>
            </View>
          </View>
        </View>
      ) : error ? null : (
        <Text style={styles.emptyText}>表示できるレシピがありません。</Text>
      )}

      <View style={styles.viewport} onLayout={onViewportLayout}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <ScrollView horizontal contentContainerStyle={styles.scrollContent}>
            <View style={{ width: canvasWidth * scale, height: canvasHeight * scale }}>
              <View style={{ width: canvasWidth, height: canvasHeight, transform: [{ scale }], transformOrigin: "top left" }}>
                {layout.links.map((link) => {
                  const parent = positionById.get(link.parentId)!;
                  const parentCenter = cardLeft(parent.x) + CARD_WIDTH / 2;
                  const parentBottom = cardTop(parent.depth) + CARD_HEIGHT;
                  const branchY = parentBottom + ROW_GAP / 2;
                  const childCenters = link.childIds.map((childId) => cardLeft(positionById.get(childId)!.x) + CARD_WIDTH / 2);
                  const branchLeft = Math.min(parentCenter, ...childCenters);
                  const branchRight = Math.max(parentCenter, ...childCenters);
                  const childTop = cardTop(parent.depth + 1);

                  return (
                    <Fragment key={`link-${link.parentId}`}>
                      <View
                        style={[styles.line, { left: parentCenter - LINE / 2, top: parentBottom, width: LINE, height: branchY - parentBottom }]}
                      />
                      {branchRight > branchLeft ? (
                        <View
                          style={[
                            styles.line,
                            { left: branchLeft - LINE / 2, top: branchY - LINE / 2, width: branchRight - branchLeft + LINE, height: LINE },
                          ]}
                        />
                      ) : null}
                      {childCenters.map((center, index) => (
                        <View
                          key={link.childIds[index]}
                          style={[styles.line, { left: center - LINE / 2, top: branchY, width: LINE, height: childTop - branchY }]}
                        />
                      ))}
                    </Fragment>
                  );
                })}

                {layout.nodes.map(({ node, depth, x }) => {
                  const isCurrent = node.id === currentId;
                  return (
                    <Pressable
                      key={node.id}
                      style={[styles.card, { left: cardLeft(x), top: cardTop(depth) }, isCurrent && styles.cardCurrent]}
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

function LegendItem({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.legendItem}>
      <MaterialIcons name={icon} size={13} color={colors.mutedForest} />
      <Text style={styles.legendText}>{label}</Text>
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
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  legendText: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  zoomControls: {
    flexDirection: "row",
    gap: 6,
  },
  zoomButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  zoomButtonActive: {
    backgroundColor: colors.roastedBean,
    borderColor: colors.roastedBean,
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
    borderRadius: LINE / 2,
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
