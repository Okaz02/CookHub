import { useCallback } from "react";
import { useLocalSearchParams } from "expo-router";
import { fetchFollowers } from "../../../../lib/api-user";
import { ListScreen } from "../../../../components/user/ListScreen";
import { UserList } from "../../../../components/user/UserList";

export default function Followers() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const fetcher = useCallback(() => fetchFollowers(username).then((apiResponse) => apiResponse.data), [username]);
  return (
    <ListScreen title={`${username}さんのフォロワー`} fetchList={fetcher}>
      {(users) => <UserList users={users} emptyMessage="まだフォロワーはいません" />}
    </ListScreen>
  );
}
