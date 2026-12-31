import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { toast } from "sonner-native";
import { colors, disabledStyle, spacing } from "../../theme";
import { Text } from "../ui/Text";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { errorReason } from "../../lib/api";
import type { Member } from "../../lib/api-recipe";
import type { CollaboratorRole, Person, PersonWithBio } from "../../lib/api-schema";
import { searchUsers } from "../../lib/api-user";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { ChipRow } from "../ui/ChipRow";
import { ChoiceGroup } from "../ui/ChoiceGroup";
import { IconButton } from "../ui/IconButton";
import { ListRow } from "../ui/ListRow";
import { SearchInput } from "../ui/SearchInput";
import { SettingRow } from "../ui/SettingRow";

const COLLABORATOR_ROLE_LABEL: Record<CollaboratorRole, string> = {
  viewer: "見るだけ",
  editor: "一緒に作る",
};

const MAX_USER_SUGGESTIONS = 8;
const USER_SEARCH_DEBOUNCE_MS = 250;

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
  onAdd: (member: Member) => void;
};

export function MemberSearch({ isPrivate, members, suggestedUsers, onAdd }: MemberSearchProps) {
  const { accessToken, account } = useAuth();
  const [typedName, setTypedName] = useState("");
  const [foundUsers, setFoundUsers] = useState<Person[] | null>(null);
  const searchedName = typedName.trim();

  useEffect(() => {
    if (!searchedName) return;
    let isCancelled = false;
    const debounceTimer = setTimeout(() => {
      searchUsers(searchedName, accessToken)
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
  }, [searchedName, accessToken]);

  const listedUserIds = [account?.user_id, ...members.map((member) => member.user_id)];
  const addableUsers = ((searchedName ? foundUsers : suggestedUsers) ?? []).filter((user) => !listedUserIds.includes(user.user_id)).slice(0, MAX_USER_SUGGESTIONS);
  const isNobodyFound = searchedName !== "" && foundUsers !== null && addableUsers.length === 0;

  function addUser(user: Person) {
    setTypedName("");
    onAdd({ ...user, role: isPrivate ? "viewer" : "editor" });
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
  onRemove?: () => void;
  onLeave?: () => void;
};

export function MemberRow({ member, isPrivate, disabled = false, onChangeRole, onRemove, onLeave }: MemberRowProps) {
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
      {onRemove && <IconButton icon="close" label={`${member.username}さんを外す`} onPress={onRemove} disabled={disabled} />}
    </View>
  ) : (
    <View style={styles.memberControls}>
      <Text preset="meta" style={[styles.memberRole, idleStyle]}>{COLLABORATOR_ROLE_LABEL[member.role]}</Text>
      {isOwnRow && onLeave && <Button label="抜ける" variant="destructive" onPress={onLeave} disabled={disabled} />}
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
      <Text preset="body" style={idleStyle} numberOfLines={2}>
        {member.username}
        {isOwnRow ? "（あなた）" : ""}
      </Text>
      {isIdleViewer && <Text preset="meta">公開中はだれでも見られます</Text>}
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
  memberRole: {
    color: colors.mutedForest,
  },
});
