import { useCallback, useMemo } from "react";
import { Text, View, StyleSheet, TextInput, Pressable, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { formatRelativeTime, getForkTypeLabel, getTrend } from "../../lib/api-recipe";
import { useAuth } from "../../context/AuthContext";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { RecipeCard } from "../../components/RecipeCard";
import { colors, textStyles } from "../../theme";

export default function Index() {
  const router = useRouter();
  const { token } = useAuth();
  const fetchTrend = useCallback(() => getTrend(token).then((res) => res.data), [token]);
  const { data } = useFocusedRequest(fetchTrend);
  const trendRecipes = useMemo(() => data ?? [], [data]);

  const recentArrangements = useMemo(
    () =>
      [...trendRecipes]
        .filter((recipe) => recipe.is_fork)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 10),
    [trendRecipes]
  );

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.container}>
      <Text style={textStyles.h1Text}>世界のレシピを、みんなで改良。</Text>
      <Text style={textStyles.h3Text}>CookHubは、レシピの更新を記録したり、レシピを自分に合うようにアレンジ、より良いアレンジをもとのレシピに統合</Text>

      <Pressable style={styles.button} onPress={() => router.push("/tabs/post/write")}>
        <Text style={styles.buttonText}>+ レシピを作る</Text>
      </Pressable>

      <TextInput style={styles.inputBox} placeholder="レシピを検索" onFocus={() => router.push("/tabs/search")} />
      <View style={styles.rowBetween}>
        <Text style={textStyles.h2Text}>人気のレシピ</Text>
        <Pressable onPress={() => router.push("/tabs/search")}>
          <Text style={textStyles.text}>すべて見る</Text>
        </Pressable>
      </View>

      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentContainerStyle={styles.listContainer}>

        {trendRecipes.map((recipe) => (
          <RecipeCard key={recipe.id} recipe={recipe} width={300}>
            <Text style={textStyles.text}>{recipe.owner.username}</Text>
          </RecipeCard>
        ))}

        {trendRecipes.length === 0 ? <Text style={textStyles.text}>まだ公開されたレシピがありません。</Text> : null}

      </ScrollView>

      <View style={styles.rowBetween}>
        <Text style={textStyles.h2Text}>新しいアレンジ</Text>
      </View>

      <ScrollView style={styles.updateScrollView} contentContainerStyle={styles.listContainer}>

        {recentArrangements.map((recipe) => (
          <Pressable key={recipe.id} style={styles.update} onPress={() => router.push(`/tabs/recipe/${recipe.id}`)}>
            <View style={styles.rowStartExpand}>
              <View style={styles.userIcon} />
              <View style={styles.updateInfo}>
                <Text style={textStyles.h4Text}>
                  {recipe.owner.username}さんが{getForkTypeLabel(recipe.fork_type)}しました
                </Text>
                <Text style={textStyles.text}>{formatRelativeTime(recipe.created_at)}</Text>
                <View style={styles.updateMessage}>
                  <Text style={textStyles.h4Text}>{recipe.title}</Text>
                </View>
              </View>
            </View>
          </Pressable>
        ))}

        {recentArrangements.length === 0 ? <Text style={textStyles.text}>まだアレンジされたレシピがありません。</Text> : null}

      </ScrollView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  container: {
    alignContent: "center",
    gap: 20,
    padding: 20,
  },
  listContainer: {
    gap: 20,
  },
  updateScrollView: {
    maxHeight: 300,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowStartExpand: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "flex-start",
  },
  updateInfo: {
    flex: 1,
    alignSelf: "stretch",
  },
  button: {
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.roastedBean,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    color: colors.linenCream,
  },
  inputBox: {
    textAlign: "center",
    padding: 20,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
    color: colors.onSurface,
  },
  userIcon: {
    height: 35,
    width: 35,
    borderRadius: 17.5,
    marginRight: 10,
    backgroundColor: colors.outline,
  },
  update: {
    height: 125,
    padding: 20,
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: 20,
  },
  updateMessage: {
    flex: 1,
    justifyContent: "center",
  },
});
