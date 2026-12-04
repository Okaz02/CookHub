import { useCallback } from "react";
import { useLocalSearchParams } from "expo-router";
import { getFollowers } from "../../../../lib/api-user";
import { ListScreen } from "../../../../components/user/ListScreen";
import { UserList } from "../../../../components/user/UserList";

export default function Followers() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const fetcher = useCallback(() => getFollowers(username).then((res) => res.data), [username]);
  return (
    <ListScreen title={`${username}さんのフォロワー`} fetcher={fetcher}>
      {(users) => <UserList users={users} empty="まだフォロワーはいません" />}
    </ListScreen>
  );
}
