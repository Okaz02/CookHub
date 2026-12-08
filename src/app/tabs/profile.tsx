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

const BIO_MAX = 300;

export default function Profile() {
  const { account, token, replaceAccount } = useAuth();
  const [selected, setSelected] = useState<ProfileStat | "proposals">("recipes");
  const [direction, setDirection] = useState<ProposalDirection>("received");
  const [isAvatarBusy, setIsAvatarBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [bioDraft, setBioDraft] = useState<string | null>(null);
  const [isBioBusy, setIsBioBusy] = useState(false);

  const fetchProfile = useMemo(
    () =>
      token && account
        ? () =>
            Promise.all([
              fetchUserProfile(account.username, token).then((apiResponse) => apiResponse.data),
              fetchMyRecipes(token).then((apiResponse) => apiResponse.data),
              fetchReceivedPullRequests(token).then((apiResponse) => apiResponse.data),
              fetchMyPullRequests(token).then((apiResponse) => apiResponse.data),
            ]).then(([profile, recipes, received, sent]) => ({
              profile,
              recipes,
              received,
              sent,
            }))
        : null,
    [token, account]
  );
  const { data, isLoading, setData } = useFocusedRequest(fetchProfile);

  async function changeAvatar() {
    if (!token) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (result.canceled || !result.assets?.[0]) return;
    setIsAvatarBusy(true);
    setMessage("");
    try {
      const url = await uploadImage(result.assets[0].uri, token);
      const res = await updateProfile({ avatar_url: url }, token);
      replaceAccount(res.data);
      setData((prev) => prev && { ...prev, profile: { ...prev.profile, avatar_url: url } });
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
      const res = await updateProfile({ bio: bioDraft }, token);
      replaceAccount(res.data);
      setData((prev) => prev && { ...prev, profile: { ...prev.profile, bio: res.data.bio } });
      setBioDraft(null);
    } catch {
      setMessage("自己紹介を保存できませんでした。");
    } finally {
      setIsBioBusy(false);
    }
  }

  if (!account) return null;

  const profile = data?.profile ?? account;
  const received = data?.received ?? [];
  const sent = data?.sent ?? [];
  const proposals = direction === "received" ? received : sent;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ProfileHeader
        profile={bioDraft === null ? profile : { ...profile, bio: null }}
        onPressAvatar={changeAvatar}
        isAvatarBusy={isAvatarBusy}
        selectedStat={selected}
        onSelect={setSelected}
        action={
          bioDraft === null ? (
            <Button
              label={profile.bio ? "自己紹介を編集" : "自己紹介を書く"}
              icon="edit"
              variant="text"
              size="small"
              onPress={() => setBioDraft(profile.bio ?? "")}
            />
          ) : null
        }
        extraStats={[{ key: "proposals" as const, label: "提案", count: received.length + sent.length }]}
        bioFooter={
          bioDraft === null ? null : (
            <View style={styles.bioForm}>
              <TextField
                value={bioDraft}
                onChangeText={setBioDraft}
                maxLength={BIO_MAX}
                multiline
                autoFocus
                placeholder="どんな料理を作っているか、どんな環境で作っているか"
              />
              <View style={styles.bioActions}>
                <Text style={styles.bioCount}>
                  {bioDraft.length}/{BIO_MAX}
                </Text>
                <Button label="やめる" variant="subtle" size="small" onPress={() => setBioDraft(null)} disabled={isBioBusy} />
                <Button label="保存" size="small" onPress={saveBio} isLoading={isBioBusy} />
              </View>
            </View>
          )
        }
      />
      {message ? <Text style={styles.error}>{message}</Text> : null}

      {isLoading && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {data && selected === "proposals" ? (
        <Section
          title="提案"
          action={
            <PillToggle
              options={[
                { key: "received", label: `届いた ${received.length}` },
                { key: "sent", label: `送った ${sent.length}` },
              ]}
              selectedKey={direction}
              onSelect={setDirection}
            />
          }
          emptyMessage={direction === "received" ? "まだ届いた提案はありません" : "まだ送った提案はありません"}
        >
          {proposals.map((pr) => (
            <ProposalRow key={pr.id} pullRequest={pr} shouldShowProposer={direction === "received"} />
          ))}
        </Section>
      ) : null}
      {data && selected !== "proposals" ? (
        <ProfileStatList selectedStat={selected} recipes={data.recipes} />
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
