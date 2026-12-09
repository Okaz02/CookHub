import type { Dispatch, SetStateAction } from "react";
import { StyleSheet, Switch, View } from "react-native";
import type { Owner, Visibility } from "../../lib/api-recipe";
import { MemberAccess, type Member } from "../recipe/MemberAccess";
import { SettingRow } from "../ui/SettingRow";
import { formStyles } from "./formStyles";

type Props = {
  owner: Owner | null;
  visibility: Visibility;
  onChangeVisibility: (visibility: Visibility) => void;
  // Edited here and sent when the recipe is saved.
  members: Member[];
  onChangeMembers: Dispatch<SetStateAction<Member[]>>;
};

// Who can see the recipe. Only its owner sees this panel.
export function VisibilityPanel({ owner, visibility, onChangeVisibility, members, onChangeMembers }: Props) {
  const isPublic = visibility === "public";
  return (
    <View style={[formStyles.panel, styles.panel]}>
      <SettingRow
        icon={isPublic ? "public" : "lock"}
        title={isPublic ? "公開" : "非公開"}
        hint={isPublic ? "だれでも見られます。" : "自分と、ここにいる人だけが見られます。"}
        control={<Switch value={isPublic} onValueChange={(shouldBePublic) => onChangeVisibility(shouldBePublic ? "public" : "private")} />}
      />
      <MemberAccess
        owner={owner}
        members={members}
        visibility={visibility}
        currentUserId={owner?.user_id ?? null}
        canManage
        onAdd={(user, role) => onChangeMembers((previousMembers) => [...previousMembers, { ...user, avatar_url: user.avatar_url ?? null, role }])}
        onChangeRole={(member, role) =>
          onChangeMembers((previousMembers) => previousMembers.map((existingMember) => (existingMember.user_id === member.user_id ? { ...existingMember, role } : existingMember)))
        }
        onRemove={(member) => onChangeMembers((previousMembers) => previousMembers.filter((existingMember) => existingMember.user_id !== member.user_id))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 12,
  },
});
