import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import { errorStatus } from "../lib/api";
import { confirmAction } from "../lib/confirm";
import { useFocusedRequest } from "../hooks/useFocusedRequest";
import { MemberAccess, type Member } from "./MemberAccess";
import {
  addCollaborator,
  getCollaborators,
  removeCollaborator,
  setCollaboratorRole,
  type Collaborator,
  type CollaboratorRole,
  type RecipeId,
  type Visibility,
} from "../lib/api-recipe";
import type { UserSummary } from "../lib/api-user";

type Props = {
  recipeId: RecipeId;
  token: string;
  visibility: Visibility;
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
      return "その人は既にメンバーです。";
    default:
      return "追加に失敗しました。";
  }
}

export function RecipeMembers({ recipeId, token, visibility, currentUserId, isOwner, onLeft }: Props) {
  const fetchMembers = useCallback(
    () => getCollaborators(recipeId, token).then((res) => res.data),
    [recipeId, token]
  );
  const { data, error, isLoading, setData } = useFocusedRequest(fetchMembers);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");

  function updateMembers(update: (prev: Collaborator[]) => Collaborator[]) {
    setData((prev) => prev && { ...prev, collaborators: update(prev.collaborators) });
  }

  async function run(action: () => Promise<void>, failure: (error: unknown) => string) {
    setIsBusy(true);
    setMessage("");
    try {
      await action();
    } catch (actionError) {
      setMessage(failure(actionError));
    } finally {
      setIsBusy(false);
    }
  }

  function handleAdd(user: UserSummary, role: CollaboratorRole) {
    run(async () => {
      const res = await addCollaborator(recipeId, user.username, role, token);
      updateMembers((prev) => [...prev, res.data]);
    }, addErrorMessage);
  }

  function handleChangeRole(member: Member, role: CollaboratorRole) {
    run(async () => {
      await setCollaboratorRole(recipeId, member.user_id, role, token);
      updateMembers((prev) => prev.map((item) => (item.user_id === member.user_id ? { ...item, role } : item)));
    }, () => "変更できませんでした。");
  }

  async function handleRemove(member: Member) {
    const leaving = member.user_id === currentUserId;
    const confirmed = await confirmAction(
      leaving ? "このレシピから抜けますか？" : `${member.username}さんを外しますか？`,
      leaving ? "非公開のあいだは見られなくなります。" : "外した人は、非公開のあいだは見られなくなります。",
      leaving ? "抜ける" : "外す"
    );
    if (!confirmed) return;

    run(async () => {
      await removeCollaborator(recipeId, member.user_id, token);
      if (leaving) {
        onLeft();
        return;
      }
      updateMembers((prev) => prev.filter((item) => item.user_id !== member.user_id));
    }, () => (leaving ? "抜けられませんでした。" : "外せませんでした。"));
  }

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <MaterialIcons name="group" size={16} color={colors.mutedForest} />
        <Text style={styles.sectionTitle}>メンバー</Text>
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.roastedBean} />
      ) : data ? (
        <MemberAccess
          owner={data.owner}
          members={data.collaborators}
          visibility={visibility}
          currentUserId={currentUserId}
          canManage={isOwner}
          disabled={isBusy}
          onAdd={handleAdd}
          onChangeRole={handleChangeRole}
          onRemove={handleRemove}
        />
      ) : null}

      {error ? <Text style={styles.errorText}>メンバーの取得に失敗しました。</Text> : null}
      {message ? <Text style={styles.errorText}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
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
  errorText: {
    fontSize: 12,
    color: colors.error,
  },
});
