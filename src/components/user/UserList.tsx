import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { spacing } from "../../theme";
import { useRouter } from "expo-router";
import type { UserSummary } from "../../lib/api-user";
import { Avatar } from "../ui/Avatar";
import { EmptyState } from "../ui/EmptyState";
import { ListRow } from "../ui/ListRow";

type Props = {
  users: UserSummary[];
  emptyMessage?: string;
  trailing?: (user: UserSummary) => ReactNode;
};

export function UserList({ users, emptyMessage, trailing }: Props) {
  const router = useRouter();
  return (
    <View style={styles.list}>
      {users.map((user) => (
        <ListRow
          key={user.user_id}
          title={user.username}
          meta={user.bio ?? undefined}
          leading={<Avatar user={user} size={24} />}
          trailing={trailing?.(user)}
          onPress={() => router.push(`/tabs/user/${user.username}`)}
        />
      ))}
      {users.length === 0 && emptyMessage ? <EmptyState icon="group">{emptyMessage}</EmptyState> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
});
