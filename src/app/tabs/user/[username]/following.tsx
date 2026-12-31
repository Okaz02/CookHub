import { useCallback } from "react";
import type { ListRange } from "../../../../lib/api";
import { fetchFollowedUsers } from "../../../../lib/api-user";
import { useAuth } from "../../../../context/AuthContext";
import { useUsernameParam } from "../../../../hooks/useUsernameParam";
import { ProfileListScreen } from "../../../../components/user/ProfileListScreen";
import { UserRow } from "../../../../components/user/UserList";
import { EmptyState } from "../../../../components/ui/EmptyState";

export default function Following() {
  const username = useUsernameParam();
  const { accessToken } = useAuth();
  const fetchFollowedUserList = useCallback((range: ListRange<"rows">) => fetchFollowedUsers(username, range, accessToken), [username, accessToken]);
  return (
    <ProfileListScreen
      title={`${username}さんがフォロー中`}
      fetchList={fetchFollowedUserList}
      renderRow={(user) => <UserRow key={user.user_id} user={user} />}
      emptyState={<EmptyState icon="group">まだだれもフォローしていません</EmptyState>}
    />
  );
}
