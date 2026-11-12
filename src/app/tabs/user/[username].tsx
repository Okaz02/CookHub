import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { useAuth } from "../../../context/AuthContext";
import { getFollowers, getFollowing, getUserProfile, getUserRecipes, setFollowing } from "../../../lib/api-user";
import { errorStatus } from "../../../lib/api";
import { useFocusedRequest } from "../../../hooks/useFocusedRequest";
import { RecipeCard } from "../../../components/RecipeCard";
import { ProfileHeader } from "../../../components/ProfileHeader";
import { SegmentedTabs } from "../../../components/SegmentedTabs";
import { UserList } from "../../../components/UserList";
import { colors } from "../../../theme";

type TabKey = "recipes" | "arrangements" | "followers" | "following";

const TABS: { key: TabKey; label: string }[] = [
  { key: "recipes", label: "レシピ" },
  { key: "arrangements", label: "アレンジ" },
  { key: "followers", label: "フォロワー" },
  { key: "following", label: "フォロー中" },
];

export default function UserPage() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const router = useRouter();
  const { token, account } = useAuth();
  const [isFollowBusy, setIsFollowBusy] = useState(false);
  const [tab, setTab] = useState<TabKey>("recipes");

  const fetchUser = useCallback(
    () =>
      Promise.all([
        getUserProfile(username, token).then((res) => res.data),
        getUserRecipes(username, token).then((res) => res.data),
        getFollowers(username).then((res) => res.data),
        getFollowing(username).then((res) => res.data),
      ]).then(([profile, recipes, followers, following]) => ({ profile, recipes, followers, following })),
    [username, token]
  );
  const { data, error, isLoading, setData } = useFocusedRequest(fetchUser);
  const isSelf = account?.username === username;

  async function toggleFollow() {
    if (!token || !data || !account) {
      router.push("/login");
      return;
    }
    const following = !data.profile.followed_by_viewer;
    setIsFollowBusy(true);
    try {
      await setFollowing(username, following, token);
      setData(
        (prev) =>
          prev && {
            ...prev,
            profile: {
              ...prev.profile,
              followed_by_viewer: following,
              followers_count: prev.profile.followers_count + (following ? 1 : -1),
            },
            followers: following
              ? [account, ...prev.followers]
              : prev.followers.filter((user) => user.user_id !== account.user_id),
          }
      );
    } finally {
      setIsFollowBusy(false);
    }
  }

  if (isLoading && !data) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={styles.centered}>
        <Text style={styles.error}>{errorStatus(error) === 404 ? "ユーザーが見つかりません。" : "読み込みに失敗しました。"}</Text>
      </View>
    );
  }

  const following = data.profile.followed_by_viewer;
  const recipes = data.recipes.filter((recipe) => (tab === "arrangements" ? recipe.is_fork : !recipe.is_fork));

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: username }} />
      <ProfileHeader
        profile={data.profile}
        activeStat={tab}
        onPressStat={(stat) => stat !== "stars" && setTab(stat)}
        action={
          isSelf ? null : (
            <Pressable
              style={[styles.followButton, following && styles.followingButton]}
              onPress={toggleFollow}
              disabled={isFollowBusy}
            >
              <Text style={[styles.followText, following && styles.followingText]}>{following ? "フォロー中" : "フォローする"}</Text>
            </Pressable>
          )
        }
      />
      <SegmentedTabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === "followers" ? <UserList users={data.followers} empty="まだフォロワーはいません。" /> : null}
      {tab === "following" ? <UserList users={data.following} empty="まだだれもフォローしていません。" /> : null}
      {tab === "recipes" || tab === "arrangements" ? (
        <>
          {recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
          {recipes.length === 0 ? (
            <Text style={styles.empty}>{tab === "recipes" ? "公開しているレシピはまだありません。" : "公開しているアレンジはまだありません。"}</Text>
          ) : null}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  content: {
    gap: 16,
    padding: 20,
  },
  error: {
    color: colors.error,
  },
  followButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.roastedBean,
  },
  followingButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: colors.roastedBean,
  },
  followText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.linenCream,
  },
  followingText: {
    color: colors.roastedBean,
  },
  empty: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: "center",
  },
});
