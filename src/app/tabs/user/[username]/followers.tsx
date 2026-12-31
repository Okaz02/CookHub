import { fetchFollowers } from "../../../../lib/api-user";
import { ProfileListScreen } from "../../../../components/user/ProfileListScreen";
import { UserRow } from "../../../../components/user/UserList";
import { EmptyState } from "../../../../components/ui/EmptyState";

export default function Followers() {
  return (
    <ProfileListScreen
      titleFor={(username) => `${username}さんのフォロワー`}
      fetchList={fetchFollowers}
      renderRow={(user) => <UserRow key={user.user_id} user={user} />}
      emptyState={<EmptyState icon="group">まだフォロワーはいません</EmptyState>}
    />
  );
}
