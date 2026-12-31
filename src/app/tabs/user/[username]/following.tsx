import { fetchFollowedUsers } from "../../../../lib/api-user";
import { ProfileListScreen } from "../../../../components/user/ProfileListScreen";
import { UserRow } from "../../../../components/user/UserList";
import { EmptyState } from "../../../../components/ui/EmptyState";

export default function Following() {
  return (
    <ProfileListScreen
      titleFor={(username) => `${username}さんがフォロー中`}
      fetchList={fetchFollowedUsers}
      renderRow={(user) => <UserRow key={user.user_id} user={user} />}
      emptyState={<EmptyState icon="group">まだだれもフォローしていません</EmptyState>}
    />
  );
}
