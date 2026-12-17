import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { IconName } from "../ui/icons";
import { colors, textStyles, radii, spacing } from "../../theme";
import { formatRelativeTime, type Recipe } from "../../lib/api-recipe";
import { Avatar } from "../ui/Avatar";
import { IconLabel } from "../ui/IconLabel";
import { PLACEHOLDER_IMAGE, RemoteImage } from "../ui/RemoteImage";

type Props = {
  recipe: Recipe;
  width?: number;
};

export function RecipeCard({ recipe, width }: Props) {
  const router = useRouter();

  return (
    <View style={[styles.card, width !== undefined && { width }]}>
      <Pressable onPress={() => router.push(`/tabs/recipe/${recipe.id}`)} accessibilityRole="link">
        <View style={styles.image}>
          <RemoteImage uri={recipe.thumbnail} style={styles.photo} placeholder={PLACEHOLDER_IMAGE.recipe} />
          <View style={styles.marks}>
            {recipe.is_fork ? <CornerMark icon="fork-right" label="アレンジ" /> : null}
            {recipe.visibility === "private" ? <CornerMark icon="lock" label="非公開" /> : null}
          </View>
        </View>
        <View style={styles.body}>
          <Text style={textStyles.itemTitle} numberOfLines={1}>
            {recipe.title}
          </Text>
          <IconLabel icon="edit-note" label={recipe.last_change ?? "まだ変更はありません"} labelStyle={styles.changeText} numberOfLines={1} />
          <View style={styles.footer}>
            <StatCount icon="favorite-border" count={recipe.stars_count} label="いいね" />
            <StatCount icon="history" count={recipe.changes_count} label="改良" />
            <StatCount icon="fork-right" count={recipe.arrangements_count} label="アレンジ" />
          </View>
        </View>
      </Pressable>
      <Pressable style={styles.owner} onPress={() => router.push(`/tabs/user/${recipe.owner.username}`)} accessibilityRole="link">
        <Avatar user={recipe.owner} size={24} />
        <Text style={styles.ownerText} numberOfLines={1}>
          {recipe.owner.username} ・ {formatRelativeTime(recipe.updated_at)}
        </Text>
      </Pressable>
    </View>
  );
}

function CornerMark({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.mark} accessibilityLabel={label}>
      <MaterialIcons name={icon} size={18} color={colors.linenCream} />
    </View>
  );
}

function StatCount({ icon, count, label }: { icon: IconName; count: number; label: string }) {
  return <IconLabel icon={icon} label={String(count)} iconColor={colors.outline} labelStyle={textStyles.meta} accessibilityLabel={`${label} ${count}`} />;
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    borderRadius: radii.box,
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
    top: 8,
    left: 8,
    flexDirection: "row",
    gap: spacing.xs,
  },
  mark: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(62,39,35,0.75)",
  },
  body: {
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  changeText: {
    ...textStyles.meta,
    flex: 1,
    minWidth: 0,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  owner: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  ownerText: {
    ...textStyles.meta,
    flexShrink: 1,
  },
});
