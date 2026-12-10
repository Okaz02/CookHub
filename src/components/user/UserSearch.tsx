import { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import { Avatar } from "../ui/Avatar";
import { Chip } from "../ui/Chip";
import { ChipRow } from "../ui/ChipRow";
import { useAuth } from "../../context/AuthContext";
import { fetchFollowedUsers, searchUsers, type UserSummary } from "../../lib/api-user";

const MAX_USER_SUGGESTIONS = 8;
const USER_SEARCH_DEBOUNCE_MS = 250;

type Props = {
  excludedUserIds: number[];
  onPick: (user: UserSummary) => void;
  placeholder: string;
};

// Suggests people you follow until a name is typed.
export function UserSearch({ excludedUserIds, onPick, placeholder }: Props) {
  const { account } = useAuth();
  const [typedText, setTypedText] = useState("");
  const [followedUsers, setFollowedUsers] = useState<UserSummary[]>([]);
  const [foundUsers, setFoundUsers] = useState<UserSummary[]>([]);
  const trimmedTypedText = typedText.trim();

  useEffect(() => {
    if (!account) return;
    let isCancelled = false;
    fetchFollowedUsers(account.username)
      .then((apiResponse) => !isCancelled && setFollowedUsers(apiResponse.data))
      .catch(() => {});
    return () => {
      isCancelled = true;
    };
  }, [account]);

  useEffect(() => {
    if (!trimmedTypedText) return;
    let isCancelled = false;
    const debounceTimer = setTimeout(() => {
      searchUsers(trimmedTypedText)
        .then((apiResponse) => !isCancelled && setFoundUsers(apiResponse.data))
        .catch(() => {});
    }, USER_SEARCH_DEBOUNCE_MS);
    return () => {
      isCancelled = true;
      clearTimeout(debounceTimer);
    };
  }, [trimmedTypedText]);

  const userSuggestions = (trimmedTypedText ? foundUsers : followedUsers)
    .filter((user) => user.user_id !== account?.user_id && !excludedUserIds.includes(user.user_id))
    .slice(0, MAX_USER_SUGGESTIONS);

  function pickUser(user: UserSummary) {
    onPick(user);
    setTypedText("");
  }

  return (
    <View style={styles.container}>
      <View style={styles.inputRow}>
        <MaterialIcons name="person-add-alt" size={24} color={colors.outline} />
        <TextInput
          style={styles.input}
          value={typedText}
          onChangeText={setTypedText}
          placeholder={placeholder}
          placeholderTextColor={colors.outline}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>
      {userSuggestions.length > 0 ? (
        <ChipRow>
          {userSuggestions.map((user) => (
            <Chip
              key={user.user_id}
              label={user.username}
              leading={<Avatar user={user} size={24} />}
              icon="add"
              iconAtEnd
              onPress={() => pickUser(user)}
            />
          ))}
        </ChipRow>
      ) : trimmedTypedText ? (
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
    gap: 4,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 12,
    color: colors.onSurface,
  },
  hint: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
});
