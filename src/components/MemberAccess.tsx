import { Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import { Avatar } from "./Avatar";
import { UserSearch } from "./UserSearch";
import type { CollaboratorRole, Owner, Visibility } from "../lib/api-recipe";
import type { UserSummary } from "../lib/api-user";

export type Member = Owner & { role: CollaboratorRole };

export const ROLE_LABELS: Record<CollaboratorRole, string> = {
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
  const you = (userId: number) => (userId === currentUserId ? "（あなた）" : "");

  return (
    <View style={styles.container}>
      {canManage ? (
        <View style={styles.add}>
          <Text style={styles.label}>{isPublic ? "一緒に作る人を追加" : "見られる人・一緒に作る人を追加"}</Text>
          <UserSearch
            excludeIds={members.map((member) => member.user_id)}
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
              {you(owner.user_id)}
            </Text>
            <Text style={styles.ownerLabel}>オーナー</Text>
          </View>
        ) : null}
        {members.map((member) => {
          const idle = isPublic && member.role === "viewer";
          const isMe = member.user_id === currentUserId;
          return (
            <View key={member.user_id} style={styles.memberBlock}>
              <View style={[styles.row, idle && styles.idle]}>
                <Avatar user={member} size={28} />
                <Text style={styles.name} numberOfLines={1}>
                  {member.username}
                  {you(member.user_id)}
                </Text>
                {canManage ? (
                  <View style={styles.roles}>
                    {(["viewer", "editor"] as const).map((role) => {
                      const active = member.role === role;
                      const blocked = role === "viewer" && isPublic && !active;
                      return (
                        <Pressable
                          key={role}
                          style={[styles.role, active && styles.roleActive]}
                          onPress={() => !active && onChangeRole(member, role)}
                          disabled={disabled || blocked}
                        >
                          <Text style={[styles.roleText, active && styles.roleTextActive, blocked && styles.roleTextBlocked]}>
                            {ROLE_LABELS[role]}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <Text style={styles.roleLabel}>{ROLE_LABELS[member.role]}</Text>
                )}
                {canManage || isMe ? (
                  <Pressable style={styles.remove} onPress={() => onRemove(member)} disabled={disabled} hitSlop={6}>
                    {isMe && !canManage ? (
                      <Text style={styles.leaveText}>抜ける</Text>
                    ) : (
                      <MaterialIcons name="close" size={18} color={colors.outline} />
                    )}
                  </Pressable>
                ) : null}
              </View>
              {idle ? <Text style={styles.idleNote}>公開中はだれでも見られます</Text> : null}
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
  roles: {
    flexDirection: "row",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    overflow: "hidden",
  },
  role: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: colors.surfaceContainerLowest,
  },
  roleActive: {
    backgroundColor: colors.roastedBean,
  },
  roleText: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  roleTextActive: {
    color: colors.linenCream,
    fontWeight: "700",
  },
  roleTextBlocked: {
    color: colors.outlineVariant,
  },
  remove: {
    paddingHorizontal: 2,
  },
  leaveText: {
    fontSize: 12,
    color: colors.error,
  },
  idleNote: {
    marginLeft: 36,
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
});
