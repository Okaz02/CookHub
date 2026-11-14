import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors } from "../theme";
import type { UserSummary } from "../lib/api-user";
import { Avatar } from "./Avatar";
import { ListRow } from "./ListRow";

type Props = {
  users: UserSummary[];
  empty?: string;
  trailing?: (user: UserSummary) => ReactNode;
};

export function UserList({ users, empty, trailing }: Props) {
  const router = useRouter();
  return (
    <View style={styles.list}>
      {users.map((user) => (
        <ListRow
          key={user.user_id}
          title={user.username}
          meta={user.bio ?? undefined}
          leading={<Avatar user={user} size={40} />}
          trailing={trailing?.(user)}
          onPress={() => router.push(`/tabs/user/${user.username}`)}
        />
      ))}
      {users.length === 0 && empty ? <Text style={styles.empty}>{empty}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  empty: {
    padding: 16,
    fontSize: 12,
    textAlign: "center",
    color: colors.onSurfaceVariant,
  },
});
