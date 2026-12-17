import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import type { IconName } from "../ui/icons";
import { colors, pressedStyles, textStyles, radii, spacing } from "../../theme";
import { formatRelativeTime, type Recipe } from "../../lib/api-recipe";
import { Byline } from "../ui/Byline";
import { IconLabel } from "../ui/IconLabel";
import { ImageBadge } from "../ui/ImageBadge";
import { PLACEHOLDER_IMAGE, RemoteImage } from "../ui/RemoteImage";

type Props = {
  recipe: Recipe;
  width?: number;
};

export function RecipeCard({ recipe, width }: Props) {
  const router = useRouter();

  return (
    <View style={[styles.card, width !== undefined && { width }]}>
      <Pressable style={({ pressed }) => pressed && pressedStyles.highlight} onPress={() => router.push(`/tabs/recipe/${recipe.id}`)} accessibilityRole="link">
        <View style={styles.image}>
          <RemoteImage uri={recipe.thumbnail} style={styles.photo} placeholder={PLACEHOLDER_IMAGE.recipe} />
          <View style={styles.marks}>
            {recipe.is_fork ? <ImageBadge icon="fork-right" label="アレンジ" /> : null}
            {recipe.visibility === "private" ? <ImageBadge icon="lock" label="非公開" /> : null}
          </View>
        </View>
        <View style={styles.body}>
          <Text style={textStyles.itemTitle} numberOfLines={1}>
            {recipe.title}
          </Text>
          <IconLabel icon="edit-note" label={recipe.last_change ?? "まだ変更はありません"} numberOfLines={1} />
          <View style={styles.footer}>
            <StatCount icon="favorite-border" count={recipe.stars_count} label="いいね" />
            <StatCount icon="history" count={recipe.changes_count} label="改良" />
            <StatCount icon="fork-right" count={recipe.arrangements_count} label="アレンジ" />
          </View>
        </View>
      </Pressable>
      <Byline user={recipe.owner} onPress={() => router.push(`/tabs/user/${recipe.owner.username}`)} style={styles.owner}>
        {formatRelativeTime(recipe.updated_at)}
      </Byline>
    </View>
  );
}

function StatCount({ icon, count, label }: { icon: IconName; count: number; label: string }) {
  return <IconLabel icon={icon} label={String(count)} variant="quiet" accessibilityLabel={`${label} ${count}`} />;
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    borderRadius: radii.box,
    borderCurve: "continuous",
    backgroundColor: colors.surfaceContainerLow,
  },
  // The photo stays inside its frame, whatever size the file is, so it never covers the title.
  image: {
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
  marks: {
    position: "absolute",
    top: spacing.sm,
    left: spacing.sm,
    flexDirection: "row",
    gap: spacing.xs,
  },
  body: {
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  owner: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
});
