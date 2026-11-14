import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { useAuth } from "../../../context/AuthContext";
import { getFollowers, getFollowing, getUserProfile, getUserRecipes, setFollowing } from "../../../lib/api-user";
import { errorStatus } from "../../../lib/api";
import { useFocusedRequest } from "../../../hooks/useFocusedRequest";
import { ProfileHeader, type ProfileStat } from "../../../components/ProfileHeader";
import { ProfileStatList } from "../../../components/ProfileStatList";
import { colors } from "../../../theme";

export default function UserPage() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const router = useRouter();
  const { token, account } = useAuth();
  const [isFollowBusy, setIsFollowBusy] = useState(false);
  const [stat, setStat] = useState<ProfileStat>("recipes");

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

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: username }} />
      <ProfileHeader
        profile={data.profile}
        active={stat}
        onSelect={setStat}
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
      <ProfileStatList stat={stat} recipes={data.recipes} followers={data.followers} following={data.following} />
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
});
