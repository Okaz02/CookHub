import { useCallback } from "react";
import { fetchFollowedUsers } from "../../../../lib/api-user";
import { useUsernameParam } from "../../../../hooks/useUsernameParam";
import { ProfileListScreen } from "../../../../components/user/ProfileListScreen";
import { UserList } from "../../../../components/user/UserList";

export default function Following() {
  const username = useUsernameParam();
  const fetchFollowedUserList = useCallback(() => fetchFollowedUsers(username), [username]);
  return (
    <ProfileListScreen title={`${username}さんがフォロー中`} fetchList={fetchFollowedUserList}>
      {(users) => <UserList users={users} emptyMessage="まだだれもフォローしていません" />}
    </ProfileListScreen>
  );
}
