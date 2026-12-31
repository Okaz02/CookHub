import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { toast } from "sonner-native";
import { textStyles, spacing } from "../../theme";
import { errorReason } from "../../lib/api";
import { Avatar } from "../ui/Avatar";
import { Chip } from "../ui/Chip";
import { ChipRow } from "../ui/ChipRow";
import { SearchInput } from "../ui/SearchInput";
import { useAuth } from "../../context/AuthContext";
import { fetchFollowedUsers, searchUsers, type UserSummary } from "../../lib/api-user";

const MAX_USER_SUGGESTIONS = 8;
const USER_SEARCH_DEBOUNCE_MS = 250;

type Props = {
  excludedUserIds: number[];
  onPick: (user: UserSummary) => void;
};

export function UserSearch({ excludedUserIds, onPick }: Props) {
  const { account, accessToken } = useAuth();
  const [typedText, setTypedText] = useState("");
  const [followedUsers, setFollowedUsers] = useState<UserSummary[]>([]);
  const [foundUsers, setFoundUsers] = useState<UserSummary[] | null>(null);
  const trimmedTypedText = typedText.trim();

  useEffect(() => {
    if (!account) return;
    let isCancelled = false;
    fetchFollowedUsers(account.username, accessToken)
      .then((users) => !isCancelled && setFollowedUsers(users))
      .catch(() => {});
    return () => {
      isCancelled = true;
    };
  }, [account]);

  useEffect(() => {
    if (!trimmedTypedText) return;
    let isCancelled = false;
    const debounceTimer = setTimeout(() => {
      searchUsers(trimmedTypedText, accessToken)
        .then((users) => !isCancelled && setFoundUsers(users))
        .catch((error: unknown) => {
          if (isCancelled) return;
          setFoundUsers(null);
          toast.error("ユーザーを検索できませんでした。", { description: errorReason(error) });
        });
    }, USER_SEARCH_DEBOUNCE_MS);
    return () => {
      isCancelled = true;
      clearTimeout(debounceTimer);
    };
  }, [trimmedTypedText, accessToken]);

  const userSuggestions = (trimmedTypedText ? (foundUsers ?? []) : followedUsers)
    .filter((user) => user.user_id !== account?.user_id && !excludedUserIds.includes(user.user_id))
    .slice(0, MAX_USER_SUGGESTIONS);

  function pickUser(user: UserSummary) {
    onPick(user);
    setTypedText("");
  }

  return (
    <View style={styles.container}>
      <SearchInput
        icon="person-add-alt"
        value={typedText}
        onChangeText={setTypedText}
        placeholder="ユーザー名で探す"
        autoCapitalize="none"
        autoCorrect={false}
      />
      {userSuggestions.length > 0 && (
        <ChipRow layout="scroll">
          {userSuggestions.map((user) => (
            <Chip
              key={user.user_id}
              label={user.username}
              leading={<Avatar user={user} />}
              onPress={() => pickUser(user)}
            />
          ))}
        </ChipRow>
      )}
      {userSuggestions.length === 0 && trimmedTypedText !== "" && foundUsers !== null && <Text style={styles.hint}>見つかりませんでした。</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  hint: textStyles.meta,
});
