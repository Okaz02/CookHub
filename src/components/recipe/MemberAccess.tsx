import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";
import { Avatar } from "../ui/Avatar";
import { UserSearch } from "../user/UserSearch";
import { ChoiceGroup } from "../ui/ChoiceGroup";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";
import type { CollaboratorRole, Owner, Visibility } from "../../lib/api-recipe";
import type { UserSummary } from "../../lib/api-user";

export type Member = Owner & { role: CollaboratorRole };

export const COLLABORATOR_ROLE_LABEL: Record<CollaboratorRole, string> = {
  viewer: "見るだけ",
  editor: "一緒に作る",
};

type Props = {
  owner: Owner | null;
  members: Member[];
  visibility: Visibility;
  currentUserId: number | null;
  canManage: boolean;
  disabled?: boolean;
  onAdd: (user: UserSummary, role: CollaboratorRole) => void;
  onChangeRole: (member: Member, role: CollaboratorRole) => void;
  onRemove: (member: Member) => void;
};

export function MemberAccess({ owner, members, visibility, currentUserId, canManage, disabled = false, onAdd, onChangeRole, onRemove }: Props) {
  const isPublic = visibility === "public";
  const youSuffix = (userId: number) => (userId === currentUserId ? "（あなた）" : "");

  return (
    <View style={styles.container}>
      {canManage ? (
        <View style={styles.add}>
          <Text style={styles.label}>{isPublic ? "一緒に作る人を追加" : "見られる人・一緒に作る人を追加"}</Text>
          <UserSearch
            excludedUserIds={members.map((member) => member.user_id)}
            onPick={(user) => onAdd(user, isPublic ? "editor" : "viewer")}
            placeholder="ユーザー名で探す"
          />
        </View>
      ) : null}

      <View style={styles.list}>
        {owner ? (
          <View style={styles.row}>
            <Avatar user={owner} size={28} />
            <Text style={styles.name} numberOfLines={1}>
              {owner.username}
              {youSuffix(owner.user_id)}
            </Text>
            <Text style={styles.ownerLabel}>オーナー</Text>
          </View>
        ) : null}
        {members.map((member) => {
          const isIdleViewer = isPublic && member.role === "viewer";
          const isCurrentUser = member.user_id === currentUserId;
          return (
            <View key={member.user_id} style={styles.memberBlock}>
              <View style={[styles.row, isIdleViewer && styles.idle]}>
                <Avatar user={member} size={28} />
                <Text style={styles.name} numberOfLines={1}>
                  {member.username}
                  {youSuffix(member.user_id)}
                </Text>
                {canManage ? (
                  <ChoiceGroup
                    options={[
                      { key: "viewer", label: COLLABORATOR_ROLE_LABEL.viewer, disabled: isPublic },
                      { key: "editor", label: COLLABORATOR_ROLE_LABEL.editor },
                    ]}
                    selectedKey={member.role}
                    onSelect={(role) => onChangeRole(member, role)}
                    disabled={disabled}
                  />
                ) : (
                  <Text style={styles.roleLabel}>{COLLABORATOR_ROLE_LABEL[member.role]}</Text>
                )}
                {canManage || isCurrentUser ? (
                  isCurrentUser && !canManage ? (
                    <Button label="抜ける" variant="danger" onPress={() => onRemove(member)} disabled={disabled} />
                  ) : (
                    <IconButton
                      icon="close"
                      label={`${member.username}さんを外す`}
                      variant="plain"
                      color={colors.outline}
                      onPress={() => onRemove(member)}
                      disabled={disabled}
                    />
                  )
                ) : null}
              </View>
              {isIdleViewer ? <Text style={styles.idleNote}>公開中はだれでも見られます</Text> : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  add: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
  },
  list: {
    gap: 4,
  },
  memberBlock: {
    gap: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 40,
  },
  idle: {
    opacity: 0.45,
  },
  name: {
    flex: 1,
    fontSize: 13,
    color: colors.onSurface,
  },
  ownerLabel: {
    fontSize: 12,
    color: colors.outline,
    paddingRight: 4,
  },
  roleLabel: {
    fontSize: 12,
    color: colors.mutedForest,
  },
  idleNote: {
    marginLeft: 36,
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
});
