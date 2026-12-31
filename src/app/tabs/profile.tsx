import { useMemo, useState, type ReactElement } from "react";
import { FormProvider, useWatch } from "react-hook-form";
import { toast } from "sonner-native";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { TextField } from "../../components/ui/TextField";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { errorReason, totalOf, type ListRange } from "../../lib/api";
import type { OwnPageList, UserPageList } from "../../lib/api-schema";
import { PULL_REQUEST_STATUS_LABEL } from "../../lib/api-pull-request";
import { formatRelativeTime } from "../../lib/api-recipe";
import { fetchOwnPage, updateProfile, uploadImage } from "../../lib/api-user";
import { usePagedRequest } from "../../hooks/usePagedRequest";
import { ProfileHeader } from "../../components/user/ProfileHeader";
import { profileRecipeRows } from "../../components/user/ProfileRecipeSection";
import { ProposerByline } from "../../components/proposal/ProposerByline";
import { ListRow } from "../../components/ui/ListRow";
import { rowsOrEmptyState } from "../../components/ui/EmptyState";
import { ChoiceGroup } from "../../components/ui/ChoiceGroup";
import { Button } from "../../components/ui/Button";
import { colors, spacing } from "../../theme";
import { Text } from "../../components/ui/Text";
import { bioSchema, MAX_BIO_LENGTH } from "../../lib/form-schemas";
import { useValidatedForm } from "../../hooks/useValidatedForm";
import { Screen } from "../../components/ui/Screen";

type ProposalList = Exclude<OwnPageList, UserPageList>;

const NO_PROPOSALS_MESSAGE: Record<ProposalList, string> = {
  received_pull_requests: "まだ届いた提案はありません",
  sent_pull_requests: "まだ送った提案はありません",
};

export default function Profile() {
  const router = useRouter();
  const { account, accessToken, replaceAccount } = useAuth();
  const [selectedSection, setSelectedSection] = useState<UserPageList | "proposals">("original_recipes");
  const [selectedProposalList, setSelectedProposalList] = useState<ProposalList>("received_pull_requests");
  const [isAvatarBusy, setIsAvatarBusy] = useState(false);
  const [isEditingBio, setIsEditingBio] = useState(false);

  const fetchShownOwnPage = useMemo(() => (accessToken ? (range: ListRange<OwnPageList>) => fetchOwnPage(range, accessToken) : null), [accessToken]);
  const { data: ownPage, isLoading, setData: setOwnPage, nextPartOf } = usePagedRequest(fetchShownOwnPage, "プロフィールを読み込めませんでした。");

  async function changeAvatar() {
    if (!accessToken) return;
    const pickerResult = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (pickerResult.canceled || !pickerResult.assets[0]) return;
    setIsAvatarBusy(true);
    try {
      const avatarUrl = await uploadImage(pickerResult.assets[0].uri, "icon", accessToken);
      const updatedAccount = await updateProfile({ avatar_url: avatarUrl }, accessToken);
      replaceAccount(updatedAccount);
      setOwnPage((previousOwnPage) => previousOwnPage && { ...previousOwnPage, avatar_url: avatarUrl });
    } catch (error) {
      toast.error("アイコンを変更できませんでした。", { description: errorReason(error) });
    } finally {
      setIsAvatarBusy(false);
    }
  }

  if (!account) return null;

  const displayedProfile = ownPage ?? account;
  const receivedProposalCount = ownPage ? totalOf(ownPage, "received_pull_requests") : 0;
  const sentProposalCount = ownPage ? totalOf(ownPage, "sent_pull_requests") : 0;

  const proposalListChoice = (
    <View key="choice" style={styles.proposalListChoice}>
      <ChoiceGroup
        options={[
          { key: "received_pull_requests", label: `届いた ${receivedProposalCount}` },
          { key: "sent_pull_requests", label: `送った ${sentProposalCount}` },
        ]}
        selectedKey={selectedProposalList}
        onSelect={setSelectedProposalList}
      />
    </View>
  );
  const bioButton = !isEditingBio && (
    <Button
      label={displayedProfile.bio ? "自己紹介を編集" : "自己紹介を書く"}
      icon="edit"
      variant="text"
      size="sm"
      onPress={() => setIsEditingBio(true)}
    />
  );

  let shownRows: ReactElement[] = [];
  if (ownPage && selectedSection === "proposals") {
    const proposalRows = ownPage[selectedProposalList].map((pullRequest) => (
      <ListRow key={pullRequest.id} onPress={() => router.push(`/tabs/recipe/proposal/${pullRequest.id}`)}>
        <Text preset="itemTitle" numberOfLines={2}>
          {pullRequest.title}
        </Text>
        {selectedProposalList === "received_pull_requests" && <ProposerByline proposer={pullRequest.proposer} />}
        <Text preset="meta" numberOfLines={2}>
          「{pullRequest.target_title ?? "非公開のレシピ"}」へ ・ {PULL_REQUEST_STATUS_LABEL[pullRequest.status]} ・ {formatRelativeTime(pullRequest.created_at)}
        </Text>
      </ListRow>
    ));
    shownRows = [proposalListChoice, ...rowsOrEmptyState(proposalRows, "inbox", NO_PROPOSALS_MESSAGE[selectedProposalList])];
  } else if (ownPage && selectedSection !== "proposals") {
    shownRows = profileRecipeRows(selectedSection, ownPage);
  }

  return (
    <Screen preset="list" rows={shownRows} nextPart={nextPartOf(selectedSection === "proposals" ? selectedProposalList : selectedSection)}>
      <ProfileHeader
        profile={isEditingBio ? { ...displayedProfile, bio: null } : displayedProfile}
        onPressAvatar={changeAvatar}
        isAvatarBusy={isAvatarBusy}
        selectedStat={selectedSection}
        onSelect={setSelectedSection}
        action={bioButton}
        extraStats={[{ key: "proposals", label: "提案", count: receivedProposalCount + sentProposalCount }]}
      >
        {isEditingBio && (
          <BioForm
            savedBio={displayedProfile.bio}
            onSaved={(bio) => {
              setOwnPage((previousOwnPage) => previousOwnPage && { ...previousOwnPage, bio });
              setIsEditingBio(false);
            }}
            onCancel={() => setIsEditingBio(false)}
          />
        )}
      </ProfileHeader>

      {isLoading && <ActivityIndicator color={colors.roastedBean} />}
    </Screen>
  );
}

type BioFormProps = {
  savedBio: string | null;
  onSaved: (bio: string | null) => void;
  onCancel: () => void;
};

function BioForm({ savedBio, onSaved, onCancel }: BioFormProps) {
  const { accessToken, replaceAccount } = useAuth();
  const bioForm = useValidatedForm(bioSchema, { bio: savedBio ?? "" });
  const typedBio = useWatch({ control: bioForm.control, name: "bio" });

  const saveBio = bioForm.submitWith(async ({ bio }) => {
    if (!accessToken) return;
    try {
      const updatedAccount = await updateProfile({ bio }, accessToken);
      replaceAccount(updatedAccount);
      onSaved(updatedAccount.bio);
    } catch (error) {
      toast.error("自己紹介を保存できませんでした。", { description: errorReason(error) });
    }
  });

  return (
    <FormProvider {...bioForm}>
      <View style={styles.bioForm}>
        <TextField
          name="bio"
          maxLength={MAX_BIO_LENGTH}
          multiline
          autoFocus
          placeholder="どんな料理を作っているか、どんな環境で作っているか"
        />
        <View style={styles.bioActions}>
          <Text preset="meta" style={styles.bioCount}>
            {typedBio.length}/{MAX_BIO_LENGTH}
          </Text>
          <Button label="やめる" variant="subtle" size="sm" onPress={onCancel} disabled={bioForm.isSubmitting} />
          <Button label="保存" size="sm" onPress={saveBio} isLoading={bioForm.isSubmitting} />
        </View>
      </View>
    </FormProvider>
  );
}

const styles = StyleSheet.create({
  proposalListChoice: {
    flexDirection: "row",
  },
  bioForm: {
    gap: spacing.xs,
  },
  bioActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: spacing.md,
  },
  bioCount: {
    flex: 1,
  },
});
