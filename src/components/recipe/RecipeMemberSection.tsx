import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { colors, textStyles } from "../../theme";
import { toast } from "sonner-native";
import { errorReason } from "../../lib/api";
import { ErrorNotice } from "../ui/ErrorNotice";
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
  accessToken: string;
  visibility: Visibility;
  currentUserId: number | null;
  isOwner: boolean;
  onLeft: () => void;
};

export function RecipeMemberSection({ recipeId, accessToken, visibility, currentUserId, isOwner, onLeft }: Props) {
  const fetchMembers = useCallback(
    () => fetchCollaborators(recipeId, accessToken).then((apiResponse) => apiResponse.data),
    [recipeId, accessToken]
  );
  const { data: memberList, error: loadError, isLoading, setData: setMemberList } = useFocusedRequest(fetchMembers);
  const [isBusy, setIsBusy] = useState(false);

  function updateCollaborators(nextCollaboratorsFrom: (previousCollaborators: Collaborator[]) => Collaborator[]) {
    setMemberList((previousMemberList) => previousMemberList && { ...previousMemberList, collaborators: nextCollaboratorsFrom(previousMemberList.collaborators) });
  }

  async function runMemberAction(memberAction: () => Promise<void>, failureMessage: string) {
    setIsBusy(true);
    try {
      await memberAction();
    } catch (actionError) {
      toast.error(failureMessage, { description: errorReason(actionError) });
    } finally {
      setIsBusy(false);
    }
  }

  function addMember(user: UserSummary, role: CollaboratorRole) {
    runMemberAction(async () => {
      const addResponse = await addCollaborator(recipeId, user.username, role, accessToken);
      updateCollaborators((previousCollaborators) => [...previousCollaborators, addResponse.data]);
    }, "メンバーを追加できませんでした。");
  }

  function changeMemberRole(member: Member, role: CollaboratorRole) {
    runMemberAction(async () => {
      await setCollaboratorRole(recipeId, member.user_id, role, accessToken);
      updateCollaborators((previousCollaborators) => previousCollaborators.map((collaborator) => (collaborator.user_id === member.user_id ? { ...collaborator, role } : collaborator)));
    }, "役割を変更できませんでした。");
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
      await removeCollaborator(recipeId, member.user_id, accessToken);
      if (isLeaving) {
        onLeft();
        return;
      }
      updateCollaborators((previousCollaborators) => previousCollaborators.filter((collaborator) => collaborator.user_id !== member.user_id));
    }, isLeaving ? "このレシピから抜けられませんでした。" : `${member.username}さんを外せませんでした。`);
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

      {loadError ? <ErrorNotice message="メンバーを読み込めませんでした。" detail={errorReason(loadError)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  sectionTitle: textStyles.panelTitle,
});
