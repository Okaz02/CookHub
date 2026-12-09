import { useCallback, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { useAuth } from "../../../../context/AuthContext";
import { fetchUserPage, followOrUnfollowUser } from "../../../../lib/api-user";
import { errorReason } from "../../../../lib/api";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { ProfileHeader, type ProfileStat } from "../../../../components/user/ProfileHeader";
import { ProfileRecipeSection } from "../../../../components/user/ProfileRecipeSection";
import { Button } from "../../../../components/ui/Button";
import { colors } from "../../../../theme";
import { LoadingOrErrorScreen } from "../../../../components/ui/LoadingOrErrorScreen";

export default function UserPage() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const router = useRouter();
  const { accessToken, account } = useAuth();
  const [isFollowBusy, setIsFollowBusy] = useState(false);
  const [selectedStat, setSelectedStat] = useState<ProfileStat>("recipes");

  const fetchShownUserPage = useCallback(() => fetchUserPage(username, accessToken).then((apiResponse) => apiResponse.data), [username, accessToken]);
  const { data: userPage, error: loadError, isLoading, setData: setUserPage } = useFocusedRequest(fetchShownUserPage);
  const isOwnPage = account?.username === username;

  async function toggleFollow() {
    if (!accessToken || !userPage) {
      router.push("/login");
      return;
    }
    const shouldFollow = !userPage.followed_by_viewer;
    setIsFollowBusy(true);
    try {
      await followOrUnfollowUser(username, shouldFollow, accessToken);
      setUserPage(
        (previousUserPage) =>
          previousUserPage && {
            ...previousUserPage,
            followed_by_viewer: shouldFollow,
            followers_count: previousUserPage.followers_count + (shouldFollow ? 1 : -1),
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
      <LoadingOrErrorScreen errorMessage="ユーザーを読み込めませんでした。" errorDetail={errorReason(loadError)} />
    );
  }

  const isFollowing = userPage.followed_by_viewer;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: username }} />
      <ProfileHeader
        profile={userPage}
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
      <ProfileRecipeSection selectedStat={selectedStat} page={userPage} />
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
