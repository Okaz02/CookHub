import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, pressedStyles, radii, spacing } from "../../theme";
import { Text } from "../ui/Text";
import { formatRelativeTime, VARIANT_LABEL, type Recipe } from "../../lib/api-recipe";
import { Byline } from "../ui/Byline";
import { EmptyState } from "../ui/EmptyState";
import { IconLabel } from "../ui/IconLabel";
import type { IconName } from "../ui/icons";
import { ImageBadge } from "../ui/ImageBadge";
import { ListRow } from "../ui/ListRow";
import { PLACEHOLDER_IMAGE, RemoteImage } from "../ui/RemoteImage";

type Props = {
  recipes: (Recipe & { missing_tools?: string[] })[];
  layout?: "cards" | "carousel" | "rows";
  emptyMessage?: string;
  optionsFor?: (recipe: Recipe) => { icon?: IconName; meta: string; trailing: ReactNode };
};

// The title carries the row; everything else shares one quiet line.
function recipeMetaLine(recipe: Recipe): string {
  return [
    recipe.visibility === "private" ? "非公開" : null,
    recipe.is_fork ? VARIANT_LABEL.arrange : null,
    `いいね ${recipe.stars_count}`,
    formatRelativeTime(recipe.updated_at),
  ]
    .filter(Boolean)
    .join(" ・ ");
}

export function RecipeList({ recipes, layout = "cards", emptyMessage, optionsFor }: Props) {
  const router = useRouter();
  if (recipes.length === 0) {
    return emptyMessage ? <EmptyState icon="restaurant">{emptyMessage}</EmptyState> : null;
  }

  if (layout === "rows") {
    return (
      <View style={styles.rows}>
        {recipes.map((recipe) => {
          const rowOptions = optionsFor?.(recipe);
          return (
            <ListRow
              key={recipe.id}
              leading={<RemoteImage uri={recipe.thumbnail} style={styles.thumbnail} placeholder={PLACEHOLDER_IMAGE.recipe} />}
              trailing={rowOptions?.trailing}
              onPress={() => router.push(`/tabs/recipe/${recipe.id}`)}
            >
              <Text preset="itemTitle" numberOfLines={2}>
                {recipe.title}
              </Text>
              <Text preset="meta" numberOfLines={2}>
                {rowOptions?.meta ?? recipeMetaLine(recipe)}
              </Text>
            </ListRow>
          );
        })}
      </View>
    );
  }

  const recipeCards = recipes.map((recipe) => {
    const cardOptions = optionsFor?.(recipe);
    return (
      <View key={recipe.id} style={[styles.card, layout === "carousel" && styles.carouselCard]}>
        <Pressable style={({ pressed }) => pressed && pressedStyles.highlight} onPress={() => router.push(`/tabs/recipe/${recipe.id}`)} accessibilityRole="link">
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
            <IconLabel icon={cardOptions?.icon ?? "edit-note"} label={cardOptions?.meta ?? recipe.last_change ?? "まだ変更はありません"} numberOfLines={1} />
            <View style={styles.counts}>
              <IconLabel icon="favorite-border" label={String(recipe.stars_count)} variant="quiet" accessibilityLabel={`いいね ${recipe.stars_count}`} />
              <IconLabel icon="history" label={String(recipe.changes_count)} variant="quiet" accessibilityLabel={`改良 ${recipe.changes_count}`} />
              <IconLabel icon="fork-right" label={String(recipe.arrangements_count)} variant="quiet" accessibilityLabel={`アレンジ ${recipe.arrangements_count}`} />
            </View>
          </View>
        </Pressable>
        <Byline user={recipe.owner} onPress={() => router.push({ pathname: "/tabs/user/[username]", params: { username: recipe.owner.username } })} style={styles.owner}>
          {formatRelativeTime(recipe.updated_at)}
        </Byline>
        {cardOptions && <View style={styles.cardTrailing}>{cardOptions.trailing}</View>}
      </View>
    );
  });
  if (layout === "carousel") {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cards}>
        {recipeCards}
      </ScrollView>
    );
  }
  return <View style={styles.cards}>{recipeCards}</View>;
}

const styles = StyleSheet.create({
  cards: {
    gap: spacing.lg,
  },
  rows: {
    gap: spacing.sm,
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: radii.inner,
    borderCurve: "continuous",
  },
  card: {
    overflow: "hidden",
    borderRadius: radii.box,
    borderCurve: "continuous",
    backgroundColor: colors.surfaceContainerLow,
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
    top: spacing.sm,
    left: spacing.sm,
    flexDirection: "row",
    gap: spacing.xs,
  },
  cardBody: {
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  counts: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  cardTrailing: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  owner: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
});
