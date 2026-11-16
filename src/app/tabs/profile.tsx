import { useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../context/AuthContext";
import { getMyRecipes } from "../../lib/api-recipe";
import { getMyPullRequests, getReceivedPullRequests } from "../../lib/api-pull-request";
import { getFollowers, getFollowing, getUserProfile, updateProfile, uploadImage } from "../../lib/api-user";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { ProfileHeader, type ProfileStat } from "../../components/ProfileHeader";
import { ProfileStatList } from "../../components/ProfileStatList";
import { ProposalRow } from "../../components/ProposalRow";
import { Section } from "../../components/Section";
import { PillToggle } from "../../components/PillToggle";
import { Button } from "../../components/Button";
import { colors } from "../../theme";

type ProposalDirection = "received" | "sent";

const BIO_MAX = 300;

export default function Profile() {
  const router = useRouter();
  const { account, token, signOut, replaceAccount } = useAuth();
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
              getUserProfile(account.username, token).then((res) => res.data),
              getMyRecipes(token).then((res) => res.data),
              getReceivedPullRequests(token).then((res) => res.data),
              getMyPullRequests(token).then((res) => res.data),
              getFollowers(account.username).then((res) => res.data),
              getFollowing(account.username).then((res) => res.data),
            ]).then(([profile, recipes, received, sent, followers, following]) => ({
              profile,
              recipes,
              received,
              sent,
              followers,
              following,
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

  async function handleSignOut() {
    await signOut();
    router.replace("/welcome");
  }

  if (!account) return null;

  const profile = data?.profile ?? account;
  const received = data?.received ?? [];
  const sent = data?.sent ?? [];
  const proposals = direction === "received" ? received : sent;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Button label="マイキッチン（自分の調理環境）を管理" icon="kitchen" variant="subtle" onPress={() => router.push("/tabs/kitchens")} />

      <ProfileHeader
        profile={bioDraft === null ? profile : { ...profile, bio: null }}
        onPressAvatar={changeAvatar}
        isAvatarBusy={isAvatarBusy}
        active={selected}
        onSelect={setSelected}
        extraStats={[{ key: "proposals" as const, label: "提案", value: received.length + sent.length }]}
        action={
          <Button label="ログアウト" variant="danger" onPress={handleSignOut} />
        }
        bioFooter={
          bioDraft === null ? (
            <Button
              label={profile.bio ? "自己紹介を編集" : "自己紹介を書く"}
              variant="text"
              style={styles.bioEdit}
              onPress={() => setBioDraft(profile.bio ?? "")}
            />
          ) : (
            <View style={styles.bioForm}>
              <TextInput
                style={styles.bioInput}
                value={bioDraft}
                onChangeText={setBioDraft}
                maxLength={BIO_MAX}
                multiline
                autoFocus
                placeholder="どんな料理を作っているか、どんな環境で作っているか"
                placeholderTextColor={colors.outline}
              />
              <View style={styles.bioActions}>
                <Text style={styles.bioCount}>
                  {bioDraft.length}/{BIO_MAX}
                </Text>
                <Button label="やめる" variant="subtle" size="small" onPress={() => setBioDraft(null)} disabled={isBioBusy} />
                <Button label="保存" size="small" onPress={saveBio} loading={isBioBusy} />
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
              value={direction}
              onChange={setDirection}
            />
          }
          empty={direction === "received" ? "まだ届いた提案はありません。" : "まだ送った提案はありません。"}
        >
          {proposals.map((pr) => (
            <ProposalRow key={pr.id} pullRequest={pr} showProposer={direction === "received"} />
          ))}
        </Section>
      ) : null}
      {data && selected !== "proposals" ? (
        <ProfileStatList
          stat={selected}
          recipes={data.recipes}
          followers={data.followers}
          following={data.following}
        />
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
  bioEdit: {
    alignSelf: "flex-start",
  },
  bioForm: {
    gap: 6,
  },
  bioInput: {
    minHeight: 72,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    textAlignVertical: "top",
    color: colors.onSurface,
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
