import { useCallback, useState } from "react";
import { Stack } from "expo-router/stack";
import { toast } from "sonner-native";
import { errorReason, type ListRange } from "../../../../lib/api";
import { useAuth } from "../../../../context/AuthContext";
import { fetchUserPage, followOrUnfollowUser } from "../../../../lib/api-user";
import { usePagedRequest } from "../../../../hooks/usePagedRequest";
import { useUsernameParam } from "../../../../hooks/useUsernameParam";
import { ProfileHeader, type ProfileStat } from "../../../../components/user/ProfileHeader";
import { profileRecipeRows } from "../../../../components/user/ProfileRecipeSection";
import { Button } from "../../../../components/ui/Button";
import { LoadingScreen } from "../../../../components/ui/LoadingScreen";
import { EmptyState } from "../../../../components/ui/EmptyState";
import { Screen } from "../../../../components/ui/Screen";

export default function UserPage() {
  const username = useUsernameParam();
  const { accessToken, account } = useAuth();
  const [isFollowBusy, setIsFollowBusy] = useState(false);
  const [selectedStat, setSelectedStat] = useState<ProfileStat>("original_recipes");

  const fetchShownUserPage = useCallback((range: ListRange) => fetchUserPage(username, range, accessToken), [username, accessToken]);
  const { data: userPage, isLoading, setData: setUserPage, nextPartOf } = usePagedRequest(fetchShownUserPage, "ユーザーを読み込めませんでした。");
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

  const followLook = userPage.followed_by_viewer ? ({ label: "フォロー中", variant: "secondary" } as const) : ({ label: "フォローする", variant: "primary" } as const);

  return (
    <Screen preset="list" rows={profileRecipeRows(selectedStat, userPage)} nextPart={nextPartOf(selectedStat)}>
      <Stack.Screen options={{ title: username }} />
      <ProfileHeader
        profile={userPage}
        selectedStat={selectedStat}
        onSelect={setSelectedStat}
        action={!isOwnPage && <Button {...followLook} size="sm" onPress={toggleFollow} disabled={isFollowBusy} />}
      />
    </Screen>
  );
}
