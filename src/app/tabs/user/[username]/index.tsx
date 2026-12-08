import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { useAuth } from "../../../../context/AuthContext";
import { fetchUserProfile, fetchUserRecipes, followOrUnfollowUser } from "../../../../lib/api-user";
import { apiErrorMessage } from "../../../../lib/api";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { ProfileHeader, type ProfileStat } from "../../../../components/user/ProfileHeader";
import { ProfileStatList } from "../../../../components/user/ProfileStatList";
import { Button } from "../../../../components/ui/Button";
import { colors } from "../../../../theme";

export default function UserPage() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const router = useRouter();
  const { token, account } = useAuth();
  const [isFollowBusy, setIsFollowBusy] = useState(false);
  const [stat, setStat] = useState<ProfileStat>("recipes");

  const fetchUser = useCallback(
    () =>
      Promise.all([
        fetchUserProfile(username, token).then((apiResponse) => apiResponse.data),
        fetchUserRecipes(username, token).then((apiResponse) => apiResponse.data),
      ]).then(([profile, recipes]) => ({ profile, recipes })),
    [username, token]
  );
  const { data, error, isLoading, setData } = useFocusedRequest(fetchUser);
  const isSelf = account?.username === username;

  async function toggleFollow() {
    if (!token || !data) {
      router.push("/login");
      return;
    }
    const following = !data.profile.followed_by_viewer;
    setIsFollowBusy(true);
    try {
      await followOrUnfollowUser(username, following, token);
      setData(
        (prev) =>
          prev && {
            ...prev,
            profile: {
              ...prev.profile,
              followed_by_viewer: following,
              followers_count: prev.profile.followers_count + (following ? 1 : -1),
            },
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
        <Text style={styles.error}>{apiErrorMessage(error, { 404: "ユーザーが見つかりません。", default: "読み込みに失敗しました。" })}</Text>
      </View>
    );
  }

  const following = data.profile.followed_by_viewer;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: username }} />
      <ProfileHeader
        profile={data.profile}
        selectedStat={stat}
        onSelect={setStat}
        action={
          isSelf ? null : (
            <Button
              label={following ? "フォロー中" : "フォローする"}
              variant={following ? "secondary" : "primary"}
              size="small"
              onPress={toggleFollow}
              disabled={isFollowBusy}
            />
          )
        }
      />
      <ProfileStatList selectedStat={stat} recipes={data.recipes} />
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
});
