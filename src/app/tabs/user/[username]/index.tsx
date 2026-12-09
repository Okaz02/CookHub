import { useCallback, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { useAuth } from "../../../../context/AuthContext";
import { fetchUserProfile, fetchUserRecipes, followOrUnfollowUser } from "../../../../lib/api-user";
import { apiErrorMessage } from "../../../../lib/api";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { ProfileHeader, type ProfileStat } from "../../../../components/user/ProfileHeader";
import { ProfileRecipeSection } from "../../../../components/user/ProfileRecipeSection";
import { Button } from "../../../../components/ui/Button";
import { colors } from "../../../../theme";
import { LoadingOrErrorScreen } from "../../../../components/ui/LoadingOrErrorScreen";

export default function UserPage() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const router = useRouter();
  const { token, account } = useAuth();
  const [isFollowBusy, setIsFollowBusy] = useState(false);
  const [selectedStat, setSelectedStat] = useState<ProfileStat>("recipes");

  const fetchUserPage = useCallback(
    () =>
      Promise.all([
        fetchUserProfile(username, token).then((apiResponse) => apiResponse.data),
        fetchUserRecipes(username, token).then((apiResponse) => apiResponse.data),
      ]).then(([profile, recipes]) => ({ profile: profile, recipes })),
    [username, token]
  );
  const { data: userPage, error: loadError, isLoading, setData: setUserPage } = useFocusedRequest(fetchUserPage);
  const isOwnPage = account?.username === username;

  async function toggleFollow() {
    if (!token || !userPage) {
      router.push("/login");
      return;
    }
    const shouldFollow = !userPage.profile.followed_by_viewer;
    setIsFollowBusy(true);
    try {
      await followOrUnfollowUser(username, shouldFollow, token);
      setUserPage(
        (previousUserPage) =>
          previousUserPage && {
            ...previousUserPage,
            profile: {
              ...previousUserPage.profile,
              followed_by_viewer: shouldFollow,
              followers_count: previousUserPage.profile.followers_count + (shouldFollow ? 1 : -1),
            },
          }
      );
    } finally {
      setIsFollowBusy(false);
    }
  }

  if (isLoading && !userPage) {
    return (
      <LoadingOrErrorScreen />
    );
  }

  if (loadError || !userPage) {
    return (
      <LoadingOrErrorScreen errorMessage={apiErrorMessage(loadError, { 404: "ユーザーが見つかりません。", default: "読み込みに失敗しました。" })} />
    );
  }

  const isFollowing = userPage.profile.followed_by_viewer;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: username }} />
      <ProfileHeader
        profile={userPage.profile}
        selectedStat={selectedStat}
        onSelect={setSelectedStat}
        action={
          isOwnPage ? null : (
            <Button
              label={isFollowing ? "フォロー中" : "フォローする"}
              variant={isFollowing ? "secondary" : "primary"}
              size="small"
              onPress={toggleFollow}
              disabled={isFollowBusy}
            />
          )
        }
      />
      <ProfileRecipeSection selectedStat={selectedStat} recipes={userPage.recipes} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    gap: 16,
    padding: 20,
  },
});
