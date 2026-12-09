import { useCallback } from "react";
import { useLocalSearchParams } from "expo-router";
import { fetchFollowers } from "../../../../lib/api-user";
import { ProfileListScreen } from "../../../../components/user/ProfileListScreen";
import { UserList } from "../../../../components/user/UserList";

export default function Followers() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const fetchFollowerList = useCallback(() => fetchFollowers(username).then((apiResponse) => apiResponse.data), [username]);
  return (
    <ProfileListScreen title={`${username}さんのフォロワー`} fetchList={fetchFollowerList}>
      {(users) => <UserList users={users} emptyMessage="まだフォロワーはいません" />}
    </ProfileListScreen>
  );
}
