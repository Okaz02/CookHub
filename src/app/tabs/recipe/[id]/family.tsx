import { Fragment, useCallback, useMemo, useRef, type ComponentProps } from "react";
import {
  Text,
  View,
  Pressable,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../../theme";
import { useAuth } from "../../../../context/AuthContext";
import { getForkTypeLabel, getRecipeFamily, layoutFamilyTree, type FamilyNode } from "../../../../lib/api-recipe";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";

// 図の寸法（px）。1列 = カード幅 + 列の間隔、1段 = カード高さ + 段の間隔
const CARD_WIDTH = 148;
const CARD_HEIGHT = 76;
const COLUMN_GAP = 14;
const ROW_GAP = 44;
const PADDING = 20;
const LINE = 2;
const COLUMN_WIDTH = CARD_WIDTH + COLUMN_GAP;
const ROW_HEIGHT = CARD_HEIGHT + ROW_GAP;

type IconName = ComponentProps<typeof MaterialIcons>["name"];

function forkIcon(node: FamilyNode): IconName {
  if (!node.is_fork) return "restaurant";
  return node.fork_type === "port" ? "swap-horiz" : "fork-right";
}

function cardLeft(x: number) {
  return PADDING + x * COLUMN_WIDTH;
}

function cardTop(depth: number) {
  return PADDING + depth * ROW_HEIGHT;
}

export default function RecipeFamily() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipeId = Number(id);
  const router = useRouter();
  const { token } = useAuth();
  const { width: screenWidth } = useWindowDimensions();
  const horizontalScrollRef = useRef<ScrollView>(null);

  const fetchFamily = useCallback(() => getRecipeFamily(recipeId, token).then((res) => res.data), [recipeId, token]);
  const { data, error, isLoading } = useFocusedRequest(fetchFamily);
  const currentId = data?.current_id ?? null;
  const isTruncated = data?.truncated ?? false;
  const layout = useMemo(() => layoutFamilyTree(data?.nodes ?? []), [data]);

  const positionById = useMemo(
    () => new Map(layout.nodes.map((item) => [item.node.id, item])),
    [layout]
  );
  const canvasWidth = PADDING * 2 + Math.max(layout.columns, 1) * COLUMN_WIDTH - COLUMN_GAP;
  const canvasHeight = PADDING * 2 + Math.max(layout.depthCount, 1) * ROW_HEIGHT - ROW_GAP;

  // 開いたときに、いま見ているレシピが画面の真ん中に来るよう横にずらす
  const scrollToCurrent = useCallback(() => {
    const current = currentId != null ? positionById.get(currentId) : undefined;
    if (!current) return;
    const centerX = cardLeft(current.x) + CARD_WIDTH / 2;
    horizontalScrollRef.current?.scrollTo({ x: Math.max(0, centerX - screenWidth / 2), animated: false });
  }, [currentId, positionById, screenWidth]);

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  const derivedCount = Math.max(layout.nodes.length - 1, 0);

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "家系図" }} />
      {error ? <Text style={styles.errorText}>家系図の取得に失敗しました。</Text> : null}

      {layout.nodes.length > 0 ? (
        <View style={styles.header}>
          <Text style={styles.summary}>
            このレシピの一族: {layout.nodes.length} 件（派生 {derivedCount} 件）
            {isTruncated ? "\n派生が多いため、一部のみ表示しています。" : ""}
          </Text>
          <View style={styles.legend}>
            <LegendItem icon="restaurant" label="オリジナル" />
            <LegendItem icon="fork-right" label="アレンジ" />
            <LegendItem icon="swap-horiz" label="移植" />
          </View>
        </View>
      ) : error ? null : (
        <Text style={styles.emptyText}>表示できるレシピがありません。</Text>
      )}

      <ScrollView style={styles.scroll}>
        <ScrollView
          ref={horizontalScrollRef}
          horizontal
          showsHorizontalScrollIndicator
          onContentSizeChange={scrollToCurrent}
        >
          <View style={{ width: canvasWidth, height: canvasHeight }}>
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
                  {/* 親から下へ伸びる幹 */}
                  <View
                    style={[styles.line, { left: parentCenter - LINE / 2, top: parentBottom, width: LINE, height: branchY - parentBottom }]}
                  />
                  {/* 子へ分かれる横枝 */}
                  {branchRight > branchLeft ? (
                    <View style={[styles.line, { left: branchLeft - LINE / 2, top: branchY - LINE / 2, width: branchRight - branchLeft + LINE, height: LINE }]} />
                  ) : null}
                  {/* 各子へ降りる枝 */}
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
                    <MaterialIcons
                      name={forkIcon(node)}
                      size={14}
                      color={isCurrent ? colors.linenCream : colors.mutedForest}
                    />
                    <Text style={[styles.cardKind, isCurrent && styles.cardTextCurrent]} numberOfLines={1}>
                      {isCurrent ? "いま見ているレシピ" : getForkTypeLabel(node.fork_type)}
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
        </ScrollView>
      </ScrollView>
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
    gap: 6,
  },
  summary: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  legend: {
    flexDirection: "row",
    gap: 12,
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
  scroll: {
    flex: 1,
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
