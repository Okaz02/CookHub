import { useMemo, useState } from "react";
import { toast } from "sonner-native";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { TextField } from "../../components/ui/TextField";
import { FormScope } from "../../components/form/FormScope";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../context/AuthContext";
import { errorReason } from "../../lib/api";
import { fetchOwnPage, updateProfile, uploadImage } from "../../lib/api-user";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { ProfileHeader, type ProfileStat } from "../../components/user/ProfileHeader";
import { ProfileRecipeSection } from "../../components/user/ProfileRecipeSection";
import { ProposalRow } from "../../components/proposal/ProposalRow";
import { Section } from "../../components/ui/Section";
import { EmptyState } from "../../components/ui/EmptyState";
import { ChoiceGroup } from "../../components/ui/ChoiceGroup";
import { Button } from "../../components/ui/Button";
import { colors, textStyles, spacing } from "../../theme";
import { bioSchema, MAX_BIO_LENGTH } from "../../lib/form-schemas";
import { useCurrentFormValue, useValidatedForm } from "../../hooks/useValidatedForm";

type ProposalDirection = "received" | "sent";

export default function Profile() {
  const { account, accessToken, replaceAccount } = useAuth();
  const [selectedSection, setSelectedSection] = useState<ProfileStat | "proposals">("recipes");
  const [proposalDirection, setProposalDirection] = useState<ProposalDirection>("received");
  const [isAvatarBusy, setIsAvatarBusy] = useState(false);
  const [isEditingBio, setIsEditingBio] = useState(false);
  const bioForm = useValidatedForm(bioSchema, { bio: "" });
  const typedBio = useCurrentFormValue(bioForm, "bio");

  const fetchShownOwnPage = useMemo(() => (accessToken ? () => fetchOwnPage(accessToken).then((apiResponse) => apiResponse.data) : null), [accessToken]);
  const { data: ownPage, isLoading, setData: setOwnPage } = useFocusedRequest(fetchShownOwnPage, "プロフィールを読み込めませんでした。");

  async function changeAvatar() {
    if (!accessToken) return;
    const pickerResult = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (pickerResult.canceled || !pickerResult.assets?.[0]) return;
    setIsAvatarBusy(true);
    try {
      const avatarUrl = await uploadImage(pickerResult.assets[0].uri, accessToken);
      const updateResponse = await updateProfile({ avatar_url: avatarUrl }, accessToken);
      replaceAccount(updateResponse.data);
      setOwnPage((previousOwnPage) => previousOwnPage && { ...previousOwnPage, avatar_url: avatarUrl });
    } catch (error) {
      toast.error("アイコンを変更できませんでした。", { description: errorReason(error) });
    } finally {
      setIsAvatarBusy(false);
    }
  }

  function startEditingBio(savedBio: string | null) {
    bioForm.reset({ bio: savedBio ?? "" });
    setIsEditingBio(true);
  }

  const saveBio = bioForm.submitWith(async ({ bio }) => {
    if (!accessToken) return;
    try {
      const updateResponse = await updateProfile({ bio }, accessToken);
      replaceAccount(updateResponse.data);
      setOwnPage((previousOwnPage) => previousOwnPage && { ...previousOwnPage, bio: updateResponse.data.bio });
      setIsEditingBio(false);
    } catch (error) {
      toast.error("自己紹介を保存できませんでした。", { description: errorReason(error) });
    }
  });

  if (!account) return null;

  const displayedProfile = ownPage ?? account;
  const receivedProposals = ownPage?.received_pull_requests ?? [];
  const sentProposals = ownPage?.sent_pull_requests ?? [];
  const shownProposals = proposalDirection === "received" ? receivedProposals : sentProposals;

  return (
    <KeyboardAwareScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bottomOffset={spacing.xxxl}>
      <ProfileHeader
        profile={isEditingBio ? { ...displayedProfile, bio: null } : displayedProfile}
        onPressAvatar={changeAvatar}
        isAvatarBusy={isAvatarBusy}
        selectedStat={selectedSection}
        onSelect={setSelectedSection}
        action={
          isEditingBio ? null : (
            <Button
              label={displayedProfile.bio ? "自己紹介を編集" : "自己紹介を書く"}
              icon="edit"
              variant="text"
              size="sm"
              onPress={() => startEditingBio(displayedProfile.bio)}
            />
          )
        }
        extraStats={[{ key: "proposals" as const, label: "提案", count: receivedProposals.length + sentProposals.length }]}
        bioFooter={
          isEditingBio ? (
            <FormScope form={bioForm}>
              <View style={styles.bioForm}>
                <TextField
                  name="bio"
                  maxLength={MAX_BIO_LENGTH}
                  multiline
                  autoFocus
                  placeholder="どんな料理を作っているか、どんな環境で作っているか"
                />
                <View style={styles.bioActions}>
                  <Text style={styles.bioCount}>
                    {typedBio.length}/{MAX_BIO_LENGTH}
                  </Text>
                  <Button label="やめる" variant="subtle" size="sm" onPress={() => setIsEditingBio(false)} disabled={bioForm.isSubmitting} />
                  <Button label="保存" size="sm" onPress={saveBio} isLoading={bioForm.isSubmitting} />
                </View>
              </View>
            </FormScope>
          ) : null
        }
      />

      {isLoading && !ownPage ? <ActivityIndicator color={colors.roastedBean} /> : null}
      {ownPage && selectedSection === "proposals" ? (
        <Section
          title="提案"
          action={
            <ChoiceGroup
              options={[
                { key: "received", label: `届いた ${receivedProposals.length}` },
                { key: "sent", label: `送った ${sentProposals.length}` },
              ]}
              selectedKey={proposalDirection}
              onSelect={setProposalDirection}
            />
          }
        >
          {shownProposals.length === 0 && (
            <EmptyState icon="inbox">{proposalDirection === "received" ? "まだ届いた提案はありません" : "まだ送った提案はありません"}</EmptyState>
          )}
          {shownProposals.map((pullRequest) => (
            <ProposalRow key={pullRequest.id} pullRequest={pullRequest} shouldShowProposer={proposalDirection === "received"} />
          ))}
        </Section>
      ) : null}
      {ownPage && selectedSection !== "proposals" ? (
        <ProfileRecipeSection selectedStat={selectedSection} page={ownPage} />
      ) : null}
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    gap: spacing.lg,
    padding: spacing.xl,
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
    ...textStyles.meta,
    flex: 1,
  },
});
