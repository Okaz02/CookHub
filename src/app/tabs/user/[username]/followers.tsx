import { useCallback } from "react";
import { fetchFollowers } from "../../../../lib/api-user";
import { useAuth } from "../../../../context/AuthContext";
import { useUsernameParam } from "../../../../hooks/useUsernameParam";
import { ProfileListScreen } from "../../../../components/user/ProfileListScreen";
import { UserList } from "../../../../components/user/UserList";

export default function Followers() {
  const username = useUsernameParam();
  const { accessToken } = useAuth();
  const fetchFollowerList = useCallback(() => fetchFollowers(username, accessToken), [username, accessToken]);
  return (
    <ProfileListScreen title={`${username}さんのフォロワー`} fetchList={fetchFollowerList}>
      {(users) => <UserList users={users} emptyMessage="まだフォロワーはいません" />}
    </ProfileListScreen>
  );
}
