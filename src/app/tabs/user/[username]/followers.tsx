import { useCallback } from "react";
import type { ListRange } from "../../../../lib/api";
import { fetchFollowers } from "../../../../lib/api-user";
import { useAuth } from "../../../../context/AuthContext";
import { useUsernameParam } from "../../../../hooks/useUsernameParam";
import { ProfileListScreen } from "../../../../components/user/ProfileListScreen";
import { UserRow } from "../../../../components/user/UserList";
import { EmptyState } from "../../../../components/ui/EmptyState";

export default function Followers() {
  const username = useUsernameParam();
  const { accessToken } = useAuth();
  const fetchFollowerList = useCallback((range: ListRange<"rows">) => fetchFollowers(username, range, accessToken), [username, accessToken]);
  return (
    <ProfileListScreen
      title={`${username}さんのフォロワー`}
      fetchList={fetchFollowerList}
      renderRow={(user) => <UserRow key={user.user_id} user={user} />}
      emptyState={<EmptyState icon="group">まだフォロワーはいません</EmptyState>}
    />
  );
}
