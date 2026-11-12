import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors } from "../theme";
import type { UserSummary } from "../lib/api-user";
import { Avatar } from "./Avatar";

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
        <View key={user.user_id} style={styles.row}>
          <Pressable style={styles.link} onPress={() => router.push(`/tabs/user/${user.username}`)}>
            <Avatar user={user} size={36} />
            <View style={styles.text}>
              <Text style={styles.name}>{user.username}</Text>
              {user.bio ? (
                <Text style={styles.bio} numberOfLines={1}>
                  {user.bio}
                </Text>
              ) : null}
            </View>
          </Pressable>
          {trailing?.(user)}
        </View>
      ))}
      {users.length === 0 && empty ? <Text style={styles.empty}>{empty}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  link: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
  },
  bio: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  empty: {
    padding: 16,
    fontSize: 12,
    textAlign: "center",
    color: colors.onSurfaceVariant,
  },
});
