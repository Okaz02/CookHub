import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useRouter } from "expo-router";
import { colors } from "../theme";
import { Avatar } from "./Avatar";
import { errorStatus } from "../lib/api";
import { confirmAction } from "../lib/confirm";
import { useFocusedRequest } from "../hooks/useFocusedRequest";
import { useAuth } from "../context/AuthContext";
import { getFollowing, searchUsers, type UserSummary } from "../lib/api-user";
import {
  addCollaborator,
  getCollaborators,
  removeCollaborator,
  type Collaborator,
} from "../lib/api-recipe";

const SEARCH_DEBOUNCE_MS = 250;
const CANDIDATE_LIMIT = 6;

type Props = {
  recipeId: number;
  token: string;
  currentUserId: number | null;
  isOwner: boolean;
  onLeft: () => void;
};

function addErrorMessage(error: unknown) {
  switch (errorStatus(error)) {
    case 400:
      return "オーナー自身は追加できません。";
    case 404:
      return "そのユーザー名のアカウントが見つかりません。";
    case 409:
      return "その人は既に共同編集者です。";
    default:
      return "招待に失敗しました。";
  }
}

export function RecipeMembers({ recipeId, token, currentUserId, isOwner, onLeft }: Props) {
  const fetchMembers = useCallback(
    () => getCollaborators(recipeId, token).then((res) => res.data),
    [recipeId, token]
  );
  const { data, error, isLoading, setData } = useFocusedRequest(fetchMembers);
  const owner = data?.owner ?? null;
  const collaborators = data?.collaborators ?? [];
  const router = useRouter();
  const { account } = useAuth();
  const [query, setQuery] = useState("");
  const [following, setFollowingUsers] = useState<UserSummary[]>([]);
  const [found, setFound] = useState<UserSummary[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");
  const typed = query.trim();

  useEffect(() => {
    if (!isOwner || !account) return;
    let cancelled = false;
    getFollowing(account.username)
      .then((res) => !cancelled && setFollowingUsers(res.data))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOwner, account]);

  useEffect(() => {
    if (!typed) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      searchUsers(typed)
        .then((res) => !cancelled && setFound(res.data))
        .catch(() => {});
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [typed]);

  const memberIds = new Set([owner?.user_id, ...collaborators.map((member) => member.user_id)]);
  const candidates = (typed ? found : following).filter((user) => !memberIds.has(user.user_id)).slice(0, CANDIDATE_LIMIT);

  function setCollaborators(update: (prev: Collaborator[]) => Collaborator[]) {
    setData((prev) => prev && { ...prev, collaborators: update(prev.collaborators) });
  }

  async function handleAdd(name: string) {
    setIsBusy(true);
    setMessage("");
    try {
      const res = await addCollaborator(recipeId, name, token);
      setCollaborators((prev) => [...prev, res.data]);
      setQuery("");
    } catch (error) {
      setMessage(addErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  async function handleRemove(member: Collaborator) {
    const leaving = member.user_id === currentUserId;
    const confirmed = await confirmAction(
      leaving ? "このレシピから抜けますか？" : `${member.username}さんを外しますか？`,
      leaving
        ? "非公開のレシピは見られなくなります。"
        : "外した人は、非公開のレシピを見られなくなります。",
      leaving ? "抜ける" : "外す"
    );
    if (!confirmed) return;

    setIsBusy(true);
    setMessage("");
    try {
      await removeCollaborator(recipeId, member.user_id, token);
      if (leaving) {
        onLeft();
        return;
      }
      setCollaborators((prev) => prev.filter((item) => item.user_id !== member.user_id));
    } catch {
      setMessage(leaving ? "抜けられませんでした。" : "外せませんでした。");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <MaterialIcons name="group" size={16} color={colors.mutedForest} />
        <Text style={styles.sectionTitle}>メンバー</Text>
      </View>
      <Text style={styles.hint}>
        メンバーはこのレシピを一緒に編集でき、非公開のときも閲覧できます。
      </Text>

      {isLoading ? (
        <ActivityIndicator color={colors.roastedBean} />
      ) : (
        <View style={styles.list}>
          {owner ? (
            <View style={styles.memberRow}>
              <Pressable style={styles.memberLink} onPress={() => router.push(`/tabs/user/${owner.username}`)}>
                <Avatar user={owner} size={24} />
                <Text style={styles.memberName}>{owner.username}</Text>
              </Pressable>
              <Text style={styles.roleBadge}>オーナー</Text>
            </View>
          ) : null}
          {collaborators.map((member) => {
            const isMe = member.user_id === currentUserId;
            const canRemove = isOwner || isMe;
            return (
              <View key={member.user_id} style={styles.memberRow}>
                <Pressable style={styles.memberLink} onPress={() => router.push(`/tabs/user/${member.username}`)}>
                  <Avatar user={member} size={24} />
                  <Text style={styles.memberName}>
                    {member.username}
                    {isMe ? "（あなた）" : ""}
                  </Text>
                </Pressable>
                <Text style={styles.roleBadge}>共同編集者</Text>
                {canRemove ? (
                  <Pressable style={styles.removeButton} onPress={() => handleRemove(member)} disabled={isBusy}>
                    <Text style={styles.removeButtonText}>{isMe ? "抜ける" : "外す"}</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      {isOwner ? (
        <View style={styles.invite}>
          <Text style={styles.inviteTitle}>一緒に編集する人を選ぶ</Text>
          <View style={styles.searchBox}>
            <MaterialIcons name="person-search" size={18} color={colors.outline} />
            <TextInput
              style={styles.input}
              value={query}
              onChangeText={setQuery}
              placeholder="ユーザー名で探す"
              placeholderTextColor={colors.outline}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
          {!typed && candidates.length > 0 ? <Text style={styles.hint}>フォロー中の人</Text> : null}
          {candidates.map((user) => (
            <View key={user.user_id} style={styles.candidate}>
              <Avatar user={user} size={28} />
              <Text style={styles.memberName}>{user.username}</Text>
              <Pressable
                style={[styles.addButton, isBusy && styles.addButtonDisabled]}
                onPress={() => handleAdd(user.username)}
                disabled={isBusy}
              >
                <MaterialIcons name="person-add" size={16} color={colors.linenCream} />
                <Text style={styles.addButtonText}>招待</Text>
              </Pressable>
            </View>
          ))}
          {typed && candidates.length === 0 ? <Text style={styles.hint}>見つかりませんでした。</Text> : null}
        </View>
      ) : null}

      {error ? <Text style={styles.errorText}>メンバーの取得に失敗しました。</Text> : null}
      {message ? <Text style={styles.errorText}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  memberLink: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  section: {
    gap: 8,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  hint: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  list: {
    gap: 4,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  memberName: {
    flex: 1,
    fontSize: 13,
    color: colors.onSurface,
  },
  roleBadge: {
    fontSize: 11,
    color: colors.mutedForest,
  },
  removeButton: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  removeButtonText: {
    fontSize: 11,
    color: colors.error,
  },
  invite: {
    gap: 8,
    marginTop: 8,
  },
  inviteTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.onSurface,
  },
  searchBox: {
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
  candidate: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: colors.roastedBean,
  },
  addButtonDisabled: {
    opacity: 0.5,
  },
  addButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.linenCream,
  },
  errorText: {
    fontSize: 12,
    color: colors.error,
  },
});
