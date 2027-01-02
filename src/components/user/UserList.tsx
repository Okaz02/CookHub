import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { toast } from "sonner-native";
import { colors, disabledStyle, spacing } from "@/theme";
import { Text } from "@/components/ui/Text";
import { useRouter } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useSuggestions } from "@/hooks/useSuggestions";
import { errorReason } from "@/lib/api";
import type { Member } from "@/lib/api-recipe";
import type { CollaboratorRole, Person, PersonWithBio } from "@/lib/api-schema";
import { searchUsers } from "@/lib/api-user";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { ChipRow } from "@/components/ui/ChipRow";
import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { IconButton } from "@/components/ui/IconButton";
import { InfoButton } from "@/components/ui/InfoButton";
import { ListRow } from "@/components/ui/ListRow";
import { SearchInput } from "@/components/ui/SearchInput";
import { SettingRow } from "@/components/ui/SettingRow";

const COLLABORATOR_ROLE_LABEL: Record<CollaboratorRole, string> = {
  viewer: "見るだけ",
  editor: "一緒に作る",
};

const MAX_USER_SUGGESTIONS = 8;
const DOUBLE_TAP_MS = 500;

export function UserRow({ user }: { user: Person & Partial<PersonWithBio> }) {
  const router = useRouter();
  return (
    <ListRow leading={<Avatar user={user} />} onPress={() => router.push({ pathname: "/tabs/user/[username]", params: { username: user.username } })}>
      <Text preset="itemTitle" numberOfLines={2}>
        {user.username}
      </Text>
      {user.bio ? (
        <Text preset="meta" numberOfLines={2}>
          {user.bio}
        </Text>
      ) : null}
    </ListRow>
  );
}

export function UserList({ users }: { users: Person[] }) {
  return (
    <View style={styles.list}>
      {users.map((user) => (
        <UserRow key={user.user_id} user={user} />
      ))}
    </View>
  );
}

type MemberSearchProps = {
  isPrivate: boolean;
  members: Member[];
  suggestedUsers: Person[];
  onAdd: (member: Member) => Promise<void> | void;
};

export function MemberSearch({ isPrivate, members, suggestedUsers, onAdd }: MemberSearchProps) {
  const { accessToken, account } = useAuth();
  const [typedName, setTypedName] = useState("");
  const isAdding = useRef(false);
  const searchedName = typedName.trim();
  const foundUsers = useSuggestions(
    searchedName || null,
    (name) => searchUsers(name, accessToken),
    (error) => toast.error("ユーザーを検索できませんでした。", { description: errorReason(error) })
  );

  const listedUserIds = [account?.user_id, ...members.map((member) => member.user_id)];
  const addableUsers = ((searchedName ? foundUsers : suggestedUsers) ?? []).filter((user) => !listedUserIds.includes(user.user_id)).slice(0, MAX_USER_SUGGESTIONS);
  const isNobodyFound = searchedName !== "" && foundUsers !== null && addableUsers.length === 0;

  async function addUser(user: Person) {
    if (isAdding.current) return;
    isAdding.current = true;
    setTypedName("");
    await Promise.all([onAdd({ ...user, role: isPrivate ? "viewer" : "editor" }), new Promise((resolve) => setTimeout(resolve, DOUBLE_TAP_MS))]);
    isAdding.current = false;
  }

  return (
    <SettingRow title={isPrivate ? "見られる人・一緒に作る人を追加" : "一緒に作る人を追加"}>
      <SearchInput icon="person-add-alt" value={typedName} onChangeText={setTypedName} placeholder="ユーザー名で探す" autoCapitalize="none" autoCorrect={false} />
      {addableUsers.length > 0 && (
        <ChipRow layout="scroll">
          {addableUsers.map((user) => (
            <Chip key={user.user_id} label={user.username} leading={<Avatar user={user} />} onPress={() => addUser(user)} />
          ))}
        </ChipRow>
      )}
      {isNobodyFound && <Text preset="meta">見つかりませんでした。</Text>}
    </SettingRow>
  );
}

type MemberRowProps = {
  member: Member;
  isPrivate: boolean;
  disabled?: boolean;
  onChangeRole?: (role: CollaboratorRole) => void;
  onRemove: () => void;
};

export function MemberRow({ member, isPrivate, disabled = false, onChangeRole, onRemove }: MemberRowProps) {
  const isOwnRow = member.user_id === useAuth().account?.user_id;
  const isIdleViewer = !isPrivate && member.role === "viewer";
  const idleStyle = isIdleViewer && disabledStyle;
  const controls = onChangeRole ? (
    <View style={[styles.memberControls, idleStyle]}>
      <ChoiceGroup
        options={[
          { key: "viewer", label: COLLABORATOR_ROLE_LABEL.viewer, disabled: !isPrivate },
          { key: "editor", label: COLLABORATOR_ROLE_LABEL.editor },
        ]}
        selectedKey={member.role}
        onSelect={onChangeRole}
        disabled={disabled}
      />
      <IconButton icon="close" label={`${member.username}さんを外す`} onPress={onRemove} disabled={disabled} />
    </View>
  ) : (
    <View style={styles.memberControls}>
      <Text preset="meta" style={[styles.memberRole, idleStyle]}>{COLLABORATOR_ROLE_LABEL[member.role]}</Text>
      {isOwnRow && <Button label="抜ける" variant="destructive" onPress={onRemove} disabled={disabled} />}
    </View>
  );
  return (
    <ListRow
      leading={
        <View style={idleStyle}>
          <Avatar user={member} />
        </View>
      }
      trailing={controls}
    >
      <View style={styles.memberName}>
        <Text preset="body" style={[styles.shrinkable, idleStyle]} numberOfLines={2}>
          {member.username}
          {isOwnRow ? "（あなた）" : ""}
        </Text>
        {isIdleViewer && <InfoButton about="「見るだけ」の人">公開中はだれでも見られます。「見るだけ」は、非公開にしたときに見られる人です。</InfoButton>}
      </View>
    </ListRow>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  memberControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  memberName: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  shrinkable: {
    flexShrink: 1,
  },
  memberRole: {
    color: colors.mutedForest,
  },
});
