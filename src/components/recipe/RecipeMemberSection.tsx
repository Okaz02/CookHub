import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { colors, controlHeight, disabledStyle, spacing, textStyles } from "../../theme";
import { toast } from "sonner-native";
import { errorReason } from "../../lib/api";
import { confirmAction } from "../../lib/confirm";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { UserSearch } from "../user/UserSearch";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { ChoiceGroup } from "../ui/ChoiceGroup";
import { IconButton } from "../ui/IconButton";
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

const COLLABORATOR_ROLE_LABEL: Record<CollaboratorRole, string> = {
  viewer: "見るだけ",
  editor: "一緒に作る",
};

type Props = {
  recipeId: RecipeId;
  accessToken: string;
  visibility: Visibility;
  currentUserId: number;
  isOwner: boolean;
  onLeft: () => void;
};

export function RecipeMemberSection({ recipeId, accessToken, visibility, currentUserId, isOwner, onLeft }: Props) {
  const fetchMembers = useCallback(() => fetchCollaborators(recipeId, accessToken), [recipeId, accessToken]);
  const { data: memberList, isLoading, setData: setMemberList } = useFocusedRequest(fetchMembers, "メンバーを読み込めませんでした。");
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
      const addedCollaborator = await addCollaborator(recipeId, user.username, role, accessToken);
      updateCollaborators((previousCollaborators) => [...previousCollaborators, addedCollaborator]);
    }, "メンバーを追加できませんでした。");
  }

  function changeMemberRole(member: Collaborator, role: CollaboratorRole) {
    runMemberAction(async () => {
      await setCollaboratorRole(recipeId, member.user_id, role, accessToken);
      updateCollaborators((previousCollaborators) => previousCollaborators.map((collaborator) => (collaborator.user_id === member.user_id ? { ...collaborator, role } : collaborator)));
    }, "役割を変更できませんでした。");
  }

  async function confirmAndRemoveMember(member: Collaborator) {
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

  if (!memberList) return isLoading ? <ActivityIndicator color={colors.roastedBean} /> : null;

  const isPublic = visibility === "public";
  const youSuffix = (userId: number) => (userId === currentUserId ? "（あなた）" : "");

  return (
    <View style={styles.section}>
      {isOwner && (
        <View style={styles.add}>
          <Text style={styles.label}>{isPublic ? "一緒に作る人を追加" : "見られる人・一緒に作る人を追加"}</Text>
          <UserSearch
            followedUsers={memberList.followed_users}
            excludedUserIds={memberList.collaborators.map((member) => member.user_id)}
            onPick={(user) => addMember(user, isPublic ? "editor" : "viewer")}
          />
        </View>
      )}

      <View style={styles.list}>
        <View style={styles.row}>
          <Avatar user={memberList.owner} />
          <Text style={styles.name} numberOfLines={1}>
            {memberList.owner.username}
            {youSuffix(memberList.owner.user_id)}
          </Text>
          <Text style={styles.ownerLabel}>オーナー</Text>
        </View>
        {memberList.collaborators.map((member) => {
          const isIdleViewer = isPublic && member.role === "viewer";
          return (
            <View key={member.user_id} style={styles.memberBlock}>
              <View style={styles.row}>
                <View style={[styles.row, styles.memberDetails, isIdleViewer && disabledStyle]}>
                  <Avatar user={member} />
                  <Text style={styles.name} numberOfLines={1}>
                    {member.username}
                    {youSuffix(member.user_id)}
                  </Text>
                  {isOwner ? (
                    <ChoiceGroup
                      options={[
                        { key: "viewer", label: COLLABORATOR_ROLE_LABEL.viewer, disabled: isPublic },
                        { key: "editor", label: COLLABORATOR_ROLE_LABEL.editor },
                      ]}
                      selectedKey={member.role}
                      onSelect={(role) => changeMemberRole(member, role)}
                      disabled={isBusy}
                    />
                  ) : (
                    <Text style={styles.roleLabel}>{COLLABORATOR_ROLE_LABEL[member.role]}</Text>
                  )}
                  {isOwner && <IconButton icon="close" label={`${member.username}さんを外す`} onPress={() => confirmAndRemoveMember(member)} disabled={isBusy} />}
                </View>
                {!isOwner && member.user_id === currentUserId && (
                  <Button label="抜ける" variant="destructive" onPress={() => confirmAndRemoveMember(member)} disabled={isBusy} />
                )}
              </View>
              {isIdleViewer && <Text style={styles.idleNote}>公開中はだれでも見られます</Text>}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  add: {
    gap: spacing.xs,
  },
  label: textStyles.metaStrong,
  list: {
    gap: spacing.xs,
  },
  memberBlock: {
    gap: spacing.xxs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: controlHeight.md,
  },
  memberDetails: {
    flex: 1,
  },
  name: {
    ...textStyles.body,
    flex: 1,
  },
  ownerLabel: {
    ...textStyles.meta,
    color: colors.outline,
    paddingRight: spacing.xs,
  },
  roleLabel: {
    ...textStyles.meta,
    color: colors.mutedForest,
  },
  idleNote: {
    ...textStyles.meta,
    marginLeft: spacing.xxxl,
  },
});
