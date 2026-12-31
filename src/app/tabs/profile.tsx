import { useMemo, useState, type ReactElement } from "react";
import { FormProvider, useWatch } from "react-hook-form";
import { toast } from "sonner-native";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { TextField } from "../../components/ui/TextField";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../context/AuthContext";
import { errorReason, totalOf, type ListRange } from "../../lib/api";
import type { OwnPageList, Person, UserPageList } from "../../lib/api-schema";
import { PULL_REQUEST_STATUS_LABEL } from "../../lib/api-pull-request";
import { formatRelativeTime } from "../../lib/api-recipe";
import { fetchOwnPage, updateProfile, uploadImage } from "../../lib/api-user";
import { usePagedRequest } from "../../hooks/usePagedRequest";
import { ProfileHeader } from "../../components/user/ProfileHeader";
import { profileRecipeRows } from "../../components/user/ProfileRecipeSection";
import { ProposalRow } from "../../components/proposal/ProposerByline";
import { rowsOrEmptyState } from "../../components/ui/EmptyState";
import { ChoiceGroup } from "../../components/ui/ChoiceGroup";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { ImageBadge } from "../../components/ui/ImageBadge";
import { colors, pressedStyles, spacing } from "../../theme";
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
  const { account, accessToken } = useAuth();
  const [selectedSection, setSelectedSection] = useState<UserPageList | "proposals">("original_recipes");
  const [selectedProposalList, setSelectedProposalList] = useState<ProposalList>("received_pull_requests");
  const [isEditingBio, setIsEditingBio] = useState(false);

  const fetchShownOwnPage = useMemo(() => (accessToken ? (range: ListRange<OwnPageList>) => fetchOwnPage(range, accessToken) : null), [accessToken]);
  const { data: ownPage, isLoading, setData: setOwnPage, nextPartOf } = usePagedRequest(fetchShownOwnPage, "プロフィールを読み込めませんでした。");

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
      <ProposalRow key={pullRequest.id} proposal={pullRequest} proposer={selectedProposalList === "received_pull_requests" ? pullRequest.proposer : undefined}>
        「{pullRequest.target_title ?? "非公開のレシピ"}」へ ・ {PULL_REQUEST_STATUS_LABEL[pullRequest.status]} ・ {formatRelativeTime(pullRequest.created_at)}
      </ProposalRow>
    ));
    shownRows = [proposalListChoice, ...rowsOrEmptyState(proposalRows, "inbox", NO_PROPOSALS_MESSAGE[selectedProposalList])];
  } else if (ownPage && selectedSection !== "proposals") {
    shownRows = profileRecipeRows(selectedSection, ownPage);
  }

  return (
    <Screen preset="list" rows={shownRows} nextPart={nextPartOf(selectedSection === "proposals" ? selectedProposalList : selectedSection)}>
      <ProfileHeader
        profile={isEditingBio ? { ...displayedProfile, bio: null } : displayedProfile}
        avatar={
          <AvatarButton
            user={displayedProfile}
            onChanged={(avatarUrl) => setOwnPage((previousOwnPage) => previousOwnPage && { ...previousOwnPage, avatar_url: avatarUrl })}
          />
        }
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

type AvatarButtonProps = {
  user: Person;
  onChanged: (avatarUrl: string) => void;
};

function AvatarButton({ user, onChanged }: AvatarButtonProps) {
  const { accessToken, replaceAccount } = useAuth();
  const [isBusy, setIsBusy] = useState(false);

  async function changeAvatar() {
    if (!accessToken) return;
    const pickerResult = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (pickerResult.canceled || !pickerResult.assets[0]) return;
    setIsBusy(true);
    try {
      const avatarUrl = await uploadImage(pickerResult.assets[0].uri, "icon", accessToken);
      const updatedAccount = await updateProfile({ avatar_url: avatarUrl }, accessToken);
      replaceAccount(updatedAccount);
      onChanged(avatarUrl);
    } catch (error) {
      toast.error("アイコンを変更できませんでした。", { description: errorReason(error) });
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <Pressable
      style={({ hovered, pressed }) => (hovered || pressed) && pressedStyles.dim}
      onPress={changeAvatar}
      disabled={isBusy}
      accessibilityRole="button"
      accessibilityLabel="アイコンを変更"
      accessibilityState={{ disabled: isBusy, busy: isBusy }}
    >
      <Avatar user={user} size="lg" />
      <View style={styles.avatarBadge}>
        <ImageBadge icon="photo-camera" isBusy={isBusy} />
      </View>
    </Pressable>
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
  avatarBadge: {
    position: "absolute",
    right: -spacing.xxs,
    bottom: -spacing.xxs,
  },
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
