import { StyleSheet, Text, View } from "react-native";
import { spacing, textStyles } from "../../theme";
import { useRouter } from "expo-router";
import type { UserSummary } from "../../lib/api-user";
import { Avatar } from "../ui/Avatar";
import { EmptyState } from "../ui/EmptyState";
import { ListRow } from "../ui/ListRow";

type Props = {
  users: UserSummary[];
  emptyMessage?: string;
};

export function UserList({ users, emptyMessage }: Props) {
  const router = useRouter();
  if (users.length === 0) {
    return emptyMessage ? <EmptyState icon="group">{emptyMessage}</EmptyState> : null;
  }

  return (
    <View style={styles.list}>
      {users.map((user) => (
        <ListRow key={user.user_id} leading={<Avatar user={user} />} onPress={() => router.push({ pathname: "/tabs/user/[username]", params: { username: user.username } })}>
          <Text style={textStyles.itemTitle} numberOfLines={2}>
            {user.username}
          </Text>
          {user.bio ? (
            <Text style={textStyles.meta} numberOfLines={2}>
              {user.bio}
            </Text>
          ) : null}
        </ListRow>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
});
