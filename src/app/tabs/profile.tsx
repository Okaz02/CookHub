import { useCallback, useMemo, useState } from "react";
import { Text, View, Image, StyleSheet, ScrollView, Pressable, ActivityIndicator, useWindowDimensions } from "react-native";
import { TabView, SceneMap, TabBar } from "react-native-tab-view";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { formatRelativeTime, getUserRecipe, type Recipe } from "../../lib/api-recipe";
import { getMyPullRequests, PULL_REQUEST_STATUS_LABEL } from "../../lib/api-pull-request";
import { RecipeStateBadges } from "../../components/RecipeStateBadges";
import { RecipeCard } from "../../components/RecipeCard";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { colors, textStyles } from "../../theme";

function RecipeListRoute({ recipes, emptyText }: { recipes: Recipe[]; emptyText: string }) {
  return (
    <ScrollView contentContainerStyle={styles.tabContent}>
      {recipes.map((recipe) => (
        <RecipeCard key={recipe.id} recipe={recipe}>
          <RecipeStateBadges recipe={recipe} />
        </RecipeCard>
      ))}
      {recipes.length === 0 ? <Text style={styles.emptyText}>{emptyText}</Text> : null}
    </ScrollView>
  );
}

function ProposalsRoute() {
  const router = useRouter();
  const { token } = useAuth();
  const fetchPullRequests = useMemo(
    () => (token ? () => getMyPullRequests(token).then((res) => res.data) : null),
    [token]
  );
  const { data, isLoading } = useFocusedRequest(fetchPullRequests);
  const pullRequests = data ?? [];

  if (isLoading) {
    return <ActivityIndicator color={colors.primary} style={styles.tabContent} />;
  }

  return (
    <ScrollView contentContainerStyle={styles.tabContent}>
      {pullRequests.map((pullRequest) => (
        <Pressable
          key={pullRequest.id}
          style={styles.listItem}
          onPress={() => router.push(`/tabs/recipe/proposal/${pullRequest.id}`)}
        >
          <Text style={textStyles.h3Text}>{pullRequest.title}</Text>
          <Text style={textStyles.h4Text}>
            「{pullRequest.target_title ?? "非公開のレシピ"}」へ ・ {PULL_REQUEST_STATUS_LABEL[pullRequest.status]}
          </Text>
          <Text style={textStyles.text}>{formatRelativeTime(pullRequest.created_at)}</Text>
        </Pressable>
      ))}
      {pullRequests.length === 0 ? <Text style={styles.emptyText}>まだ作者に送った提案がありません。</Text> : null}
    </ScrollView>
  );
}

export default function Profile() {
  const layout = useWindowDimensions();
  const router = useRouter();
  const { account, token, signOut } = useAuth();
  const [index, setIndex] = useState(0);
  const [routes] = useState([
    { key: "recipes", title: "レシピ" },
    { key: "arrangements", title: "アレンジ" },
    { key: "proposals", title: "送った提案" },
  ]);

  const fetchRecipes = useMemo(
    () => (token ? () => getUserRecipe(token).then((res) => res.data) : null),
    [token]
  );
  const { data, isLoading } = useFocusedRequest(fetchRecipes);
  const recipes = useMemo(() => data ?? [], [data]);

  const ownRecipes = useMemo(() => recipes.filter((recipe) => !recipe.is_fork), [recipes]);
  const forkedRecipes = useMemo(() => recipes.filter((recipe) => recipe.is_fork), [recipes]);

  async function handleSignOut() {
    await signOut();
    router.replace("/welcome");
  }

  const renderScene = SceneMap({
    recipes: () => <RecipeListRoute recipes={ownRecipes} emptyText="まだレシピがありません。" />,
    arrangements: () => <RecipeListRoute recipes={forkedRecipes} emptyText="まだアレンジしたレシピがありません。" />,
    proposals: ProposalsRoute,
  });

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.container}>
      <View style={styles.profile}>
        <View style={styles.profileMain}>
          <Image style={styles.profileIcon}></Image>
          <View style={styles.profileName}>
            <Text style={textStyles.h2Text}>{account?.username ?? "ゲスト"}</Text>
            <Text style={textStyles.h4Text}>{account?.email ?? ""}</Text>
          </View>
          <Pressable onPress={handleSignOut}>
            <Text style={styles.signOutText}>ログアウト</Text>
          </Pressable>
        </View>
        {isLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <View style={styles.profileStatus}>
            <View style={styles.profileStatusItem}>
              <Text style={textStyles.h2Text}>{ownRecipes.length}</Text>
              <Text style={textStyles.text}>レシピ</Text>
            </View>
            <View style={styles.lineHorizontal} />
            <View style={styles.profileStatusItem}>
              <Text style={textStyles.h2Text}>{forkedRecipes.length}</Text>
              <Text style={styles.statusLabel}>アレンジ</Text>
            </View>
          </View>
        )}
      </View>

      <TabView
        style={styles.tabView}
        navigationState={{ index, routes }}
        renderScene={renderScene}
        onIndexChange={setIndex}
        initialLayout={{ width: layout.width }}
        renderTabBar={(props) => (
          <TabBar
            {...props}
            style={styles.tabBar}
            indicatorStyle={styles.tabIndicator}
            activeColor={colors.primary}
            inactiveColor={colors.outline}
          />
        )}
      />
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
  lineVertical: {
    borderBottomColor: colors.outlineVariant,
    borderBottomWidth: 1,
  },
  lineHorizontal: {
    borderLeftColor: colors.outlineVariant,
    borderLeftWidth: 1,
    height: "100%",
  },
  profile: {
    backgroundColor: colors.surfaceContainerLowest,
    padding: 20,
    borderRadius: 20,
    gap: 20,
  },
  profileMain: {
    flexDirection: "row",
    alignItems: "center",
  },
  profileStatus: {
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  profileStatusItem: {
    alignItems: "center",
  },
  profileName: {
    flex: 1,
  },
  profileIcon: {
    backgroundColor: colors.primary,
    width: 70,
    height: 70,
    marginRight: 20,
    borderRadius: 35,
  },
  statusText: {
    color: colors.onSurface,
  },
  statusLabel: {
    color: colors.onSurfaceVariant,
  },
  signOutText: {
    fontSize: 12,
    color: colors.error,
  },
  emptyText: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: "center",
    padding: 20,
  },
  tabView: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "auto",
    height: 500,
    borderRadius: 20,
  },
  tabBar: {
    backgroundColor: colors.surfaceContainerLowest,
    elevation: 0,
    shadowOpacity: 0,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  tabIndicator: {
    backgroundColor: colors.primary,
  },
  tabContent: {
    gap: 20,
    padding: 20,
  },
  listItem: {
    backgroundColor: colors.surfaceContainerLow,
    padding: 20,
    borderRadius: 20,
  },
});
