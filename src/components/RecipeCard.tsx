import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, textStyles } from "../theme";
import { formatRelativeTime, type Recipe } from "../lib/api-recipe";
import { Avatar } from "./Avatar";
import { RecipeBadges } from "./RecipeBadges";

type Props = {
  recipe: Recipe;
  width?: number;
  servings?: number | null;
};

export function RecipeCard({ recipe, width, servings }: Props) {
  const router = useRouter();

  return (
    <Pressable
      style={[styles.card, width !== undefined && { width }]}
      onPress={() =>
        router.push({
          pathname: "/tabs/recipe/[id]",
          params: servings ? { id: String(recipe.id), servings: String(servings) } : { id: String(recipe.id) },
        })
      }
    >
      {recipe.thumbnail ? (
        <Image style={styles.image} source={{ uri: recipe.thumbnail }} />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]} />
      )}
      <View style={styles.body}>
        <Text style={textStyles.h3Text} numberOfLines={2}>
          {recipe.title}
        </Text>
        <RecipeBadges recipe={recipe} />
        {recipe.last_change ? (
          <Text style={styles.lastChange} numberOfLines={1}>
            最近の変更: {recipe.last_change}
          </Text>
        ) : null}
        <View style={styles.counts}>
          <Count icon="favorite-border" value={recipe.stars_count} />
          <Count icon="history" value={recipe.changes_count} label="回改良" />
          <Count icon="fork-right" value={recipe.arrangements_count} label="アレンジ" />
        </View>
        <Pressable style={styles.owner} onPress={() => router.push(`/tabs/user/${recipe.owner.username}`)}>
          <Avatar user={recipe.owner} size={20} />
          <Text style={styles.ownerText} numberOfLines={1}>
            {recipe.owner.username} ・ {formatRelativeTime(recipe.updated_at)}
          </Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

function Count({ icon, value, label }: { icon: "favorite-border" | "history" | "fork-right"; value: number; label?: string }) {
  return (
    <View style={styles.count}>
      <MaterialIcons name={icon} size={13} color={colors.onSurfaceVariant} />
      <Text style={styles.countText}>
        {value}
        {label ?? ""}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    borderRadius: 20,
    backgroundColor: colors.surfaceContainerLow,
  },
  image: {
    height: 180,
  },
  imagePlaceholder: {
    backgroundColor: colors.surfaceContainerHigh,
  },
  body: {
    gap: 8,
    padding: 16,
  },
  lastChange: {
    fontSize: 12,
    color: colors.mutedForest,
  },
  counts: {
    flexDirection: "row",
    gap: 12,
  },
  count: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  countText: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  owner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
  },
  ownerText: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
});
