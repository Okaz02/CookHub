import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import { Avatar } from "./Avatar";
import { useAuth } from "../context/AuthContext";
import { getFollowing, searchUsers, type UserSummary } from "../lib/api-user";

const SUGGESTION_LIMIT = 8;
const DEBOUNCE_MS = 250;

type Props = {
  excludeIds: number[];
  onPick: (user: UserSummary) => void;
  placeholder: string;
};

// Suggests people you follow until a name is typed.
export function UserSearch({ excludeIds, onPick, placeholder }: Props) {
  const { account } = useAuth();
  const [text, setText] = useState("");
  const [following, setFollowing] = useState<UserSummary[]>([]);
  const [found, setFound] = useState<UserSummary[]>([]);
  const typed = text.trim();

  useEffect(() => {
    if (!account) return;
    let cancelled = false;
    getFollowing(account.username)
      .then((res) => !cancelled && setFollowing(res.data))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [account]);

  useEffect(() => {
    if (!typed) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      searchUsers(typed)
        .then((res) => !cancelled && setFound(res.data))
        .catch(() => {});
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [typed]);

  const suggestions = (typed ? found : following)
    .filter((user) => user.user_id !== account?.user_id && !excludeIds.includes(user.user_id))
    .slice(0, SUGGESTION_LIMIT);

  function pick(user: UserSummary) {
    onPick(user);
    setText("");
  }

  return (
    <View style={styles.container}>
      <View style={styles.inputRow}>
        <MaterialIcons name="person-add-alt" size={16} color={colors.outline} />
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          placeholderTextColor={colors.outline}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>
      {suggestions.length > 0 ? (
        <View style={styles.chips}>
          {suggestions.map((user) => (
            <Pressable key={user.user_id} style={styles.chip} onPress={() => pick(user)}>
              <Avatar user={user} size={18} />
              <Text style={styles.chipText}>{user.username}</Text>
              <MaterialIcons name="add" size={14} color={colors.onSurfaceVariant} />
            </Pressable>
          ))}
        </View>
      ) : typed ? (
        <Text style={styles.hint}>見つかりませんでした。</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 4,
    paddingRight: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  chipText: {
    fontSize: 12,
    color: colors.onSurface,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 13,
    color: colors.onSurface,
  },
  hint: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
});
