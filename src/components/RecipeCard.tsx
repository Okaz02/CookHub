import type { ComponentProps } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, textStyles } from "../theme";
import { formatRelativeTime, type Recipe } from "../lib/api-recipe";
import { Avatar } from "./Avatar";

type IconName = ComponentProps<typeof MaterialIcons>["name"];

type Props = {
  recipe: Recipe;
  width?: number;
};

export function RecipeCard({ recipe, width }: Props) {
  const router = useRouter();

  return (
    <Pressable style={[styles.card, width !== undefined && { width }]} onPress={() => router.push(`/tabs/recipe/${recipe.id}`)}>
      <View style={styles.image}>
        {recipe.thumbnail ? <Image style={StyleSheet.absoluteFill} source={{ uri: recipe.thumbnail }} /> : null}
        <View style={styles.marks}>
          {recipe.is_fork ? <Mark icon="fork-right" label="アレンジ" /> : null}
          {recipe.visibility === "private" ? <Mark icon="lock" label="非公開" /> : null}
        </View>
      </View>
      <View style={styles.body}>
        <Text style={textStyles.h3Text} numberOfLines={1}>
          {recipe.title}
        </Text>
        <View style={styles.change}>
          <MaterialIcons name="edit-note" size={16} color={colors.mutedForest} />
          <Text style={styles.changeText} numberOfLines={1}>
            {recipe.last_change ?? "まだ変更はありません"}
          </Text>
        </View>
        <View style={styles.footer}>
          <Pressable style={styles.owner} onPress={() => router.push(`/tabs/user/${recipe.owner.username}`)}>
            <Avatar user={recipe.owner} size={20} />
            <Text style={styles.ownerText} numberOfLines={1}>
              {recipe.owner.username} ・ {formatRelativeTime(recipe.updated_at)}
            </Text>
          </Pressable>
          <Count icon="favorite-border" value={recipe.stars_count} label="いいね" />
          <Count icon="history" value={recipe.changes_count} label="改良" />
          <Count icon="fork-right" value={recipe.arrangements_count} label="アレンジ" />
        </View>
      </View>
    </Pressable>
  );
}

function Mark({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.mark} accessibilityLabel={label}>
      <MaterialIcons name={icon} size={14} color={colors.linenCream} />
    </View>
  );
}

function Count({ icon, value, label }: { icon: IconName; value: number; label: string }) {
  return (
    <View style={styles.count} accessibilityLabel={`${label} ${value}`}>
      <MaterialIcons name={icon} size={14} color={colors.onSurfaceVariant} />
      <Text style={styles.countText}>{value}</Text>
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
    height: 150,
    backgroundColor: colors.surfaceContainerHigh,
  },
  marks: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    gap: 6,
  },
  mark: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(62,39,35,0.75)",
  },
  body: {
    gap: 8,
    padding: 14,
  },
  change: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  changeText: {
    flex: 1,
    fontSize: 13,
    color: colors.onSurface,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  owner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  ownerText: {
    flexShrink: 1,
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  count: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  countText: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
});
