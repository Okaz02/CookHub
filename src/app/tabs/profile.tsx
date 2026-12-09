import { useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { TextField } from "../../components/ui/TextField";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../context/AuthContext";
import { fetchMyRecipes } from "../../lib/api-recipe";
import { fetchMyPullRequests, fetchReceivedPullRequests } from "../../lib/api-pull-request";
import { fetchUserProfile, updateProfile, uploadImage } from "../../lib/api-user";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { ProfileHeader, type ProfileStat } from "../../components/user/ProfileHeader";
import { ProfileStatList } from "../../components/user/ProfileStatList";
import { ProposalRow } from "../../components/proposal/ProposalRow";
import { Section } from "../../components/ui/Section";
import { PillToggle } from "../../components/ui/PillToggle";
import { Button } from "../../components/ui/Button";
import { colors } from "../../theme";

type ProposalDirection = "received" | "sent";

const MAX_BIO_LENGTH = 300;

export default function Profile() {
  const { account, token, replaceAccount } = useAuth();
  const [selectedSection, setSelectedSection] = useState<ProfileStat | "proposals">("recipes");
  const [proposalDirection, setProposalDirection] = useState<ProposalDirection>("received");
  const [isAvatarBusy, setIsAvatarBusy] = useState(false);
  const [errorMessage, setMessage] = useState("");
  const [bioDraft, setBioDraft] = useState<string | null>(null);
  const [isBioBusy, setIsBioBusy] = useState(false);

  const fetchProfilePage = useMemo(
    () =>
      token && account
        ? () =>
            Promise.all([
              fetchUserProfile(account.username, token).then((apiResponse) => apiResponse.data),
              fetchMyRecipes(token).then((apiResponse) => apiResponse.data),
              fetchReceivedPullRequests(token).then((apiResponse) => apiResponse.data),
              fetchMyPullRequests(token).then((apiResponse) => apiResponse.data),
            ]).then(([profile, recipes, receivedProposals, sentProposals]) => ({
              profile,
              recipes,
              receivedProposals,
              sentProposals,
            }))
        : null,
    [token, account]
  );
  const { data: profilePage, isLoading, setData: setProfilePage } = useFocusedRequest(fetchProfilePage);

  async function changeAvatar() {
    if (!token) return;
    const pickerResult = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (pickerResult.canceled || !pickerResult.assets?.[0]) return;
    setIsAvatarBusy(true);
    setMessage("");
    try {
      const avatarUrl = await uploadImage(pickerResult.assets[0].uri, token);
      const updateResponse = await updateProfile({ avatar_url: avatarUrl }, token);
      replaceAccount(updateResponse.data);
      setProfilePage((previousProfilePage) => previousProfilePage && { ...previousProfilePage, profile: { ...previousProfilePage.profile, avatar_url: avatarUrl } });
    } catch {
      setMessage("アイコンを変更できませんでした。");
    } finally {
      setIsAvatarBusy(false);
    }
  }

  async function saveBio() {
    if (!token || bioDraft === null) return;
    setIsBioBusy(true);
    setMessage("");
    try {
      const updateResponse = await updateProfile({ bio: bioDraft }, token);
      replaceAccount(updateResponse.data);
      setProfilePage((previousProfilePage) => previousProfilePage && { ...previousProfilePage, profile: { ...previousProfilePage.profile, bio: updateResponse.data.bio } });
      setBioDraft(null);
    } catch {
      setMessage("自己紹介を保存できませんでした。");
    } finally {
      setIsBioBusy(false);
    }
  }

  if (!account) return null;

  const displayedProfile = profilePage?.profile ?? account;
  const receivedProposals = profilePage?.receivedProposals ?? [];
  const sentProposals = profilePage?.sentProposals ?? [];
  const shownProposals = proposalDirection === "received" ? receivedProposals : sentProposals;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ProfileHeader
        profile={bioDraft === null ? displayedProfile : { ...displayedProfile, bio: null }}
        onPressAvatar={changeAvatar}
        isAvatarBusy={isAvatarBusy}
        selectedStat={selectedSection}
        onSelect={setSelectedSection}
        action={
          bioDraft === null ? (
            <Button
              label={displayedProfile.bio ? "自己紹介を編集" : "自己紹介を書く"}
              icon="edit"
              variant="text"
              size="small"
              onPress={() => setBioDraft(displayedProfile.bio ?? "")}
            />
          ) : null
        }
        extraStats={[{ key: "proposals" as const, label: "提案", count: receivedProposals.length + sentProposals.length }]}
        bioFooter={
          bioDraft === null ? null : (
            <View style={styles.bioForm}>
              <TextField
                value={bioDraft}
                onChangeText={setBioDraft}
                maxLength={MAX_BIO_LENGTH}
                multiline
                autoFocus
                placeholder="どんな料理を作っているか、どんな環境で作っているか"
              />
              <View style={styles.bioActions}>
                <Text style={styles.bioCount}>
                  {bioDraft.length}/{MAX_BIO_LENGTH}
                </Text>
                <Button label="やめる" variant="subtle" size="small" onPress={() => setBioDraft(null)} disabled={isBioBusy} />
                <Button label="保存" size="small" onPress={saveBio} isLoading={isBioBusy} />
              </View>
            </View>
          )
        }
      />
      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

      {isLoading && !profilePage ? <ActivityIndicator color={colors.primary} /> : null}
      {profilePage && selectedSection === "proposals" ? (
        <Section
          title="提案"
          action={
            <PillToggle
              options={[
                { key: "received", label: `届いた ${receivedProposals.length}` },
                { key: "sent", label: `送った ${sentProposals.length}` },
              ]}
              selectedKey={proposalDirection}
              onSelect={setProposalDirection}
            />
          }
          emptyMessage={proposalDirection === "received" ? "まだ届いた提案はありません" : "まだ送った提案はありません"}
        >
          {shownProposals.map((pullRequest) => (
            <ProposalRow key={pullRequest.id} pullRequest={pullRequest} shouldShowProposer={proposalDirection === "received"} />
          ))}
        </Section>
      ) : null}
      {profilePage && selectedSection !== "proposals" ? (
        <ProfileStatList selectedStat={selectedSection} recipes={profilePage.recipes} />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    gap: 16,
    padding: 20,
  },
  bioForm: {
    gap: 6,
  },
  bioActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 14,
  },
  bioCount: {
    flex: 1,
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  error: {
    fontSize: 12,
    color: colors.error,
    textAlign: "center",
  },
});
