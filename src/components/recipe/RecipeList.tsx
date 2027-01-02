import type { ReactElement, ReactNode } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, pressedStyles, radii, spacing } from "@/theme";
import { Text } from "@/components/ui/Text";
import { formatRelativeTime, VARIANT_LABEL } from "@/lib/api-recipe";
import type { Recipe } from "@/lib/api-schema";
import type { NextPart } from "@/hooks/usePagedRequest";
import { Byline } from "@/components/ui/Byline";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconLabel } from "@/components/ui/IconLabel";
import type { IconName } from "@/components/ui/icons";
import { ImageBadge } from "@/components/ui/ImageBadge";
import { ListRow } from "@/components/ui/ListRow";
import { PLACEHOLDER_IMAGE, RemoteImage } from "@/components/ui/RemoteImage";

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

export const RECIPE_CARD_WIDTH = 260;

type RecipeCardProps = {
  recipe: Recipe & { matched_tools?: string[] };
  icon?: IconName;
  meta?: string | null;
  trailing?: ReactNode;
};

export function RecipeCard({ recipe, icon = "edit-note", meta = recipe.last_change, trailing }: RecipeCardProps) {
  const router = useRouter();
  return (
    <Card style={styles.card}>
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
              {!!recipe.matched_tools?.length && <IconLabel icon="kitchen" label={recipe.matched_tools.join("・")} numberOfLines={1} accessibilityLabel={`合う器具 ${recipe.matched_tools.join("・")}`} />}
              {!!meta && <IconLabel icon={icon} label={meta} numberOfLines={1} />}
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
  cards: ReactElement[];
  emptyMessage: string;
  nextPart: NextPart | null;
};

export function RecipeCarousel({ cards, emptyMessage, nextPart }: RecipeCarouselProps) {
  if (cards.length === 0) return <EmptyState icon="restaurant">{emptyMessage}</EmptyState>;
  return (
    <FlatList
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.carousel}
      data={cards}
      renderItem={({ item: card }) => <View style={styles.carouselCard}>{card}</View>}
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
    flexGrow: 1,
    padding: 0,
    overflow: "hidden",
  },
  carouselCard: {
    width: RECIPE_CARD_WIDTH,
  },
  // The photo stays inside its frame, whatever size the file is, so it never covers the title.
  photoFrame: {
    width: "100%",
    aspectRatio: 16 / 9,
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
