import type { Dispatch, SetStateAction } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import type { Owner, Visibility } from "../../lib/api-recipe";
import { MemberAccess, type Member } from "../recipe/MemberAccess";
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
      <View style={styles.row}>
        <MaterialIcons name={isPublic ? "public" : "lock"} size={20} color={colors.mutedForest} />
        <View style={styles.text}>
          <Text style={formStyles.label}>{isPublic ? "公開" : "非公開"}</Text>
          <Text style={formStyles.hint}>{isPublic ? "だれでも見られます。" : "自分と、ここにいる人だけが見られます。"}</Text>
        </View>
        <Switch value={isPublic} onValueChange={(shouldBePublic) => onChangeVisibility(shouldBePublic ? "public" : "private")} />
      </View>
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
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  text: {
    flex: 1,
    gap: 2,
  },
});
