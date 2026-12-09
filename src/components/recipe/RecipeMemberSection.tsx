import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { colors, textStyles } from "../../theme";
import { apiErrorMessage, type ErrorMessagesByHttpStatus } from "../../lib/api";
import { confirmAction } from "../../lib/confirm";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { IconLabel } from "../ui/IconLabel";
import { MemberList, type Member } from "./MemberList";
import {
  addCollaborator,
  fetchCollaborators,
  removeCollaborator,
  setCollaboratorRole,
  type Collaborator,
  type CollaboratorRole,
  type RecipeId,
  type Visibility,
} from "../../lib/api-recipe";
import type { UserSummary } from "../../lib/api-user";

type Props = {
  recipeId: RecipeId;
  token: string;
  visibility: Visibility;
  currentUserId: number | null;
  isOwner: boolean;
  onLeft: () => void;
};

const ADD_MEMBER_ERRORS: ErrorMessagesByHttpStatus = {
  400: "オーナー自身は追加できません。",
  404: "そのユーザー名のアカウントが見つかりません。",
  409: "その人は既にメンバーです。",
  default: "追加に失敗しました。",
};

export function RecipeMemberSection({ recipeId, token, visibility, currentUserId, isOwner, onLeft }: Props) {
  const fetchMembers = useCallback(
    () => fetchCollaborators(recipeId, token).then((apiResponse) => apiResponse.data),
    [recipeId, token]
  );
  const { data: memberList, error: loadError, isLoading, setData: setMemberList } = useFocusedRequest(fetchMembers);
  const [isBusy, setIsBusy] = useState(false);
  const [actionErrorMessage, setActionErrorMessage] = useState("");

  function updateCollaborators(nextCollaboratorsFrom: (previousCollaborators: Collaborator[]) => Collaborator[]) {
    setMemberList((previousMemberList) => previousMemberList && { ...previousMemberList, collaborators: nextCollaboratorsFrom(previousMemberList.collaborators) });
  }

  async function runMemberAction(memberAction: () => Promise<void>, failureMessage: (error: unknown) => string) {
    setIsBusy(true);
    setActionErrorMessage("");
    try {
      await memberAction();
    } catch (actionError) {
      setActionErrorMessage(failureMessage(actionError));
    } finally {
      setIsBusy(false);
    }
  }

  function addMember(user: UserSummary, role: CollaboratorRole) {
    runMemberAction(async () => {
      const addResponse = await addCollaborator(recipeId, user.username, role, token);
      updateCollaborators((previousCollaborators) => [...previousCollaborators, addResponse.data]);
    }, (error) => apiErrorMessage(error, ADD_MEMBER_ERRORS));
  }

  function changeMemberRole(member: Member, role: CollaboratorRole) {
    runMemberAction(async () => {
      await setCollaboratorRole(recipeId, member.user_id, role, token);
      updateCollaborators((previousCollaborators) => previousCollaborators.map((collaborator) => (collaborator.user_id === member.user_id ? { ...collaborator, role } : collaborator)));
    }, () => "変更できませんでした。");
  }

  async function confirmAndRemoveMember(member: Member) {
    const isLeaving = member.user_id === currentUserId;
    const isConfirmed = await confirmAction(
      isLeaving ? "このレシピから抜けますか？" : `${member.username}さんを外しますか？`,
      isLeaving ? "非公開のあいだは見られなくなります。" : "外した人は、非公開のあいだは見られなくなります。",
      isLeaving ? "抜ける" : "外す"
    );
    if (!isConfirmed) return;

    runMemberAction(async () => {
      await removeCollaborator(recipeId, member.user_id, token);
      if (isLeaving) {
        onLeft();
        return;
      }
      updateCollaborators((previousCollaborators) => previousCollaborators.filter((collaborator) => collaborator.user_id !== member.user_id));
    }, () => (isLeaving ? "抜けられませんでした。" : "外せませんでした。"));
  }

  return (
    <View style={styles.section}>
      <IconLabel icon="group" label="メンバー" iconSize={16} labelStyle={styles.sectionTitle} />

      {isLoading ? (
        <ActivityIndicator color={colors.roastedBean} />
      ) : memberList ? (
        <MemberList
          owner={memberList.owner}
          members={memberList.collaborators}
          visibility={visibility}
          currentUserId={currentUserId}
          canManage={isOwner}
          disabled={isBusy}
          onAdd={addMember}
          onChangeRole={changeMemberRole}
          onRemove={confirmAndRemoveMember}
        />
      ) : null}

      {loadError ? <Text style={styles.errorText}>メンバーの取得に失敗しました。</Text> : null}
      {actionErrorMessage ? <Text style={styles.errorText}>{actionErrorMessage}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  sectionTitle: textStyles.panelTitle,
  errorText: {
    fontSize: 12,
    color: colors.error,
  },
});
