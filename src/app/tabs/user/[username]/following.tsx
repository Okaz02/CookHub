import { useCallback } from "react";
import { useLocalSearchParams } from "expo-router";
import { fetchFollowedUsers } from "../../../../lib/api-user";
import { ProfileListScreen } from "../../../../components/user/ProfileListScreen";
import { UserList } from "../../../../components/user/UserList";

export default function Following() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const fetchFollowedUserList = useCallback(() => fetchFollowedUsers(username).then((apiResponse) => apiResponse.data), [username]);
  return (
    <ProfileListScreen title={`${username}さんがフォロー中`} fetchList={fetchFollowedUserList}>
      {(users) => <UserList users={users} emptyMessage="まだだれもフォローしていません" />}
    </ProfileListScreen>
  );
}
