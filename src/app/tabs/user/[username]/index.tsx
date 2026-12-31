import { useCallback, useState } from "react";
import { Stack } from "expo-router/stack";
import { toast } from "sonner-native";
import { errorReason } from "../../../../lib/api";
import { useAuth } from "../../../../context/AuthContext";
import { fetchUserPage, followOrUnfollowUser } from "../../../../lib/api-user";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";
import { useUsernameParam } from "../../../../hooks/useUsernameParam";
import { ProfileHeader, type ProfileStat } from "../../../../components/user/ProfileHeader";
import { ProfileRecipeSection } from "../../../../components/user/ProfileRecipeSection";
import { Button } from "../../../../components/ui/Button";
import { LoadingScreen } from "../../../../components/ui/LoadingScreen";
import { EmptyState } from "../../../../components/ui/EmptyState";
import { Screen } from "../../../../components/ui/Screen";

export default function UserPage() {
  const username = useUsernameParam();
  const { accessToken, account } = useAuth();
  const [isFollowBusy, setIsFollowBusy] = useState(false);
  const [selectedStat, setSelectedStat] = useState<ProfileStat>("recipes");

  const fetchShownUserPage = useCallback(() => fetchUserPage(username, accessToken), [username, accessToken]);
  const { data: userPage, isLoading, setData: setUserPage } = useFocusedRequest(fetchShownUserPage, "ユーザーを読み込めませんでした。");
  const isOwnPage = account?.username === username;

  async function toggleFollow() {
    if (!accessToken || !userPage) return;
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
    } catch (error) {
      toast.error(shouldFollow ? "フォローできませんでした。" : "フォローをやめられませんでした。", { description: errorReason(error) });
    } finally {
      setIsFollowBusy(false);
    }
  }

  if (isLoading) return <LoadingScreen />;
  if (!userPage) return <EmptyState icon="error-outline">ユーザーを読み込めませんでした</EmptyState>;

  const isFollowing = userPage.followed_by_viewer;

  return (
    <Screen preset="scroll">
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
              size="sm"
              onPress={toggleFollow}
              disabled={isFollowBusy}
            />
          )
        }
      />
      <ProfileRecipeSection selectedStat={selectedStat} page={userPage} />
    </Screen>
  );
}
