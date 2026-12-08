import { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import { Avatar } from "../ui/Avatar";
import { Chip, ChipRow } from "../ui/Chip";
import { useAuth } from "../../context/AuthContext";
import { fetchFollowedUsers, searchUsers, type UserSummary } from "../../lib/api-user";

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
    fetchFollowedUsers(account.username)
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
        <ChipRow>
          {suggestions.map((user) => (
            <Chip
              key={user.user_id}
              label={user.username}
              leading={<Avatar user={user} size={18} />}
              icon="add"
              iconAtEnd
              onPress={() => pick(user)}
            />
          ))}
        </ChipRow>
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
