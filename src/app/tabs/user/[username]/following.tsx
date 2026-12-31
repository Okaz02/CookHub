import { useCallback } from "react";
import { fetchFollowedUsers } from "../../../../lib/api-user";
import { useAuth } from "../../../../context/AuthContext";
import { useUsernameParam } from "../../../../hooks/useUsernameParam";
import { ProfileListScreen } from "../../../../components/user/ProfileListScreen";
import { UserList } from "../../../../components/user/UserList";

export default function Following() {
  const username = useUsernameParam();
  const { accessToken } = useAuth();
  const fetchFollowedUserList = useCallback(() => fetchFollowedUsers(username, accessToken), [username, accessToken]);
  return (
    <ProfileListScreen title={`${username}さんがフォロー中`} fetchList={fetchFollowedUserList}>
      {(users) => <UserList users={users} emptyMessage="まだだれもフォローしていません" />}
    </ProfileListScreen>
  );
}
