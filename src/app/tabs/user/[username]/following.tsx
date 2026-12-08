import { useCallback } from "react";
import { useLocalSearchParams } from "expo-router";
import { fetchFollowedUsers } from "../../../../lib/api-user";
import { ListScreen } from "../../../../components/user/ListScreen";
import { UserList } from "../../../../components/user/UserList";

export default function Following() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const fetcher = useCallback(() => fetchFollowedUsers(username).then((apiResponse) => apiResponse.data), [username]);
  return (
    <ListScreen title={`${username}さんがフォロー中`} fetcher={fetcher}>
      {(users) => <UserList users={users} empty="まだだれもフォローしていません" />}
    </ListScreen>
  );
}
