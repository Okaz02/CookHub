import type { ReactNode } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useRouter } from "expo-router";
import { colors, pressedStyles, radii, spacing } from "../../theme";
import { Text } from "../ui/Text";
import { formatRelativeTime, VARIANT_LABEL } from "../../lib/api-recipe";
import type { Recipe } from "../../lib/api-schema";
import type { NextPart } from "../../hooks/usePagedRequest";
import { Byline } from "../ui/Byline";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { IconLabel } from "../ui/IconLabel";
import type { IconName } from "../ui/icons";
import { ImageBadge } from "../ui/ImageBadge";
import { ListRow } from "../ui/ListRow";
import { PLACEHOLDER_IMAGE, RemoteImage } from "../ui/RemoteImage";

// The title carries the row; everything else shares one quiet line.
function recipeMetaLine(recipe: Recipe, hasVariantLabel: boolean): string {
  return [
    recipe.visibility === "private" ? "非公開" : null,
    hasVariantLabel && recipe.is_fork ? VARIANT_LABEL.arrange : null,
    formatRelativeTime(recipe.updated_at),
  ]
    .filter(Boolean)
    .join(" ・ ");
}

type LikeVariant = "quiet" | "inverse";

export function LikeCount({ count, variant = "quiet" }: { count: number | undefined; variant?: LikeVariant }) {
  const shownCount = String(count ?? "-");
  return <IconLabel icon="favorite-border" label={shownCount} variant={variant} accessibilityLabel={`いいね ${shownCount}`} />;
}

type MetaWithLikesProps = {
  likes: number;
  variant?: LikeVariant;
  numberOfLines?: number;
  children: ReactNode;
};

export function MetaWithLikes({ likes, variant, numberOfLines = 2, children }: MetaWithLikesProps) {
  return (
    <View style={styles.metaWithLikes}>
      <Text preset="meta" style={[styles.metaText, variant === "inverse" && styles.inverseText]} numberOfLines={numberOfLines}>
        {children}
      </Text>
      <LikeCount count={likes} variant={variant} />
    </View>
  );
}

type RecipeRowProps = {
  recipe: Recipe;
  meta?: string;
  hasVariantLabel?: boolean;
  trailing?: ReactNode;
};

export function RecipeRow({ recipe, meta, hasVariantLabel = false, trailing }: RecipeRowProps) {
  const router = useRouter();
  return (
    <ListRow
      leading={<RemoteImage uri={recipe.thumbnail} style={styles.thumbnail} placeholder={PLACEHOLDER_IMAGE.recipe} />}
      trailing={trailing}
      onPress={() => router.push(`/tabs/recipe/${recipe.id}`)}
    >
      <Text preset="itemTitle" numberOfLines={2}>
        {recipe.title}
      </Text>
      {meta === undefined ? (
        <MetaWithLikes likes={recipe.stars_count}>{recipeMetaLine(recipe, hasVariantLabel)}</MetaWithLikes>
      ) : (
        <Text preset="meta" numberOfLines={2}>
          {meta}
        </Text>
      )}
    </ListRow>
  );
}

type RecipeCardProps = {
  recipe: Recipe & { missing_tools?: string[] };
  icon?: IconName;
  meta?: string;
  trailing?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function RecipeCard({ recipe, icon = "edit-note", meta = recipe.last_change ?? "まだ変更はありません", trailing, style }: RecipeCardProps) {
  const router = useRouter();
  return (
    <Card style={[styles.card, style]}>
      <Pressable onPress={() => router.push(`/tabs/recipe/${recipe.id}`)} accessibilityRole="link">
        {({ hovered, pressed }) => (
          <>
            <View style={styles.photoFrame}>
              <RemoteImage uri={recipe.thumbnail} style={styles.photo} placeholder={PLACEHOLDER_IMAGE.recipe} />
              <View style={styles.photoBadges}>
                {recipe.is_fork && <ImageBadge icon="fork-right" label="アレンジ" />}
                {recipe.visibility === "private" && <ImageBadge icon="lock" label="非公開" />}
              </View>
            </View>
            <View style={styles.cardBody}>
              <Text preset="itemTitle" numberOfLines={1}>
                {recipe.title}
              </Text>
              {!!recipe.missing_tools?.length && <Text preset="meta">このレシピに無い器具: {recipe.missing_tools.join("・")}</Text>}
              <IconLabel icon={icon} label={meta} numberOfLines={1} />
              <View style={styles.counts}>
                <LikeCount count={recipe.stars_count} />
                <IconLabel icon="history" label={String(recipe.changes_count)} variant="quiet" accessibilityLabel={`改良 ${recipe.changes_count}`} />
                <IconLabel icon="fork-right" label={String(recipe.arrangements_count)} variant="quiet" accessibilityLabel={`アレンジ ${recipe.arrangements_count}`} />
              </View>
            </View>
            {(hovered || pressed) && <View style={pressedStyles.highlightWholeFrame} />}
          </>
        )}
      </Pressable>
      <Byline user={recipe.owner} onPress={() => router.push({ pathname: "/tabs/user/[username]", params: { username: recipe.owner.username } })} style={styles.owner}>
        {formatRelativeTime(recipe.updated_at)}
      </Byline>
      {trailing && <View style={styles.cardTrailing}>{trailing}</View>}
    </Card>
  );
}

type RecipeCarouselProps = {
  recipes: Recipe[];
  emptyMessage: string;
  optionsFor?: (recipe: Recipe) => Pick<RecipeCardProps, "icon" | "meta" | "trailing">;
  nextPart: NextPart | null;
};

export function RecipeCarousel({ recipes, emptyMessage, optionsFor, nextPart }: RecipeCarouselProps) {
  if (recipes.length === 0) return <EmptyState icon="restaurant">{emptyMessage}</EmptyState>;
  return (
    <FlatList
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.carousel}
      data={recipes}
      renderItem={({ item: recipe }) => <RecipeCard recipe={recipe} {...optionsFor?.(recipe)} style={styles.carouselCard} />}
      ListFooterComponent={nextPart ? <ActivityIndicator animating={nextPart.isLoading} color={colors.roastedBean} /> : undefined}
      ListFooterComponentStyle={styles.carouselFooter}
      onEndReached={nextPart?.load}
      onEndReachedThreshold={1}
    />
  );
}

const styles = StyleSheet.create({
  carousel: {
    gap: spacing.lg,
  },
  carouselFooter: {
    justifyContent: "center",
  },
  metaWithLikes: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  metaText: {
    flexShrink: 1,
  },
  inverseText: {
    color: colors.linenCream,
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: radii.inner,
    borderCurve: "continuous",
  },
  card: {
    padding: 0,
    overflow: "hidden",
  },
  carouselCard: {
    width: 260,
  },
  // The photo stays inside its frame, whatever size the file is, so it never covers the title.
  photoFrame: {
    width: "100%",
    height: 148,
    overflow: "hidden",
  },
  photo: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  photoBadges: {
    position: "absolute",
    top: spacing.lg,
    left: spacing.lg,
    flexDirection: "row",
    gap: spacing.xs,
  },
  cardBody: {
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  counts: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  cardTrailing: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  owner: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
});
