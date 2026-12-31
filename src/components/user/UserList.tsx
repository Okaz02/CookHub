import { StyleSheet, View } from "react-native";
import { spacing } from "../../theme";
import { Text } from "../ui/Text";
import { useRouter } from "expo-router";
import type { UserSummary } from "../../lib/api-user";
import { Avatar } from "../ui/Avatar";
import { ListRow } from "../ui/ListRow";

export function UserRow({ user }: { user: UserSummary }) {
  const router = useRouter();
  return (
    <ListRow leading={<Avatar user={user} />} onPress={() => router.push({ pathname: "/tabs/user/[username]", params: { username: user.username } })}>
      <Text preset="itemTitle" numberOfLines={2}>
        {user.username}
      </Text>
      {user.bio ? (
        <Text preset="meta" numberOfLines={2}>
          {user.bio}
        </Text>
      ) : null}
    </ListRow>
  );
}

export function UserList({ users }: { users: UserSummary[] }) {
  return (
    <View style={styles.list}>
      {users.map((user) => (
        <UserRow key={user.user_id} user={user} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
});
