import { useMemo, useState, type ReactElement } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../context/AuthContext";
import { formatRelativeTime, getMyRecipes } from "../../lib/api-recipe";
import { getMyPullRequests, getReceivedPullRequests, PULL_REQUEST_STATUS_LABEL, type PullRequest } from "../../lib/api-pull-request";
import { getFollowers, getFollowing, getUserProfile, updateProfile, uploadImage } from "../../lib/api-user";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { RecipeCard } from "../../components/RecipeCard";
import { ProfileHeader, type ProfileStat } from "../../components/ProfileHeader";
import { UserList } from "../../components/UserList";
import { ProposerSummary } from "../../components/ProposerSummary";
import { SegmentedTabs } from "../../components/SegmentedTabs";
import { colors } from "../../theme";

type TabKey = "recipes" | "arrangements" | "received" | "sent" | "followers" | "following";

const BIO_MAX = 300;

const TABS: { key: TabKey; label: string }[] = [
  { key: "recipes", label: "レシピ" },
  { key: "arrangements", label: "アレンジ" },
  { key: "received", label: "届いた提案" },
  { key: "sent", label: "送った提案" },
];

function ProposalRow({ pullRequest, showProposer }: { pullRequest: PullRequest; showProposer: boolean }) {
  const router = useRouter();
  return (
    <Pressable style={styles.listItem} onPress={() => router.push(`/tabs/recipe/proposal/${pullRequest.id}`)}>
      <Text style={styles.listTitle}>{pullRequest.title}</Text>
      {showProposer ? <ProposerSummary proposer={pullRequest.proposer} compact /> : null}
      <Text style={styles.listMeta}>
        「{pullRequest.target_title ?? "非公開のレシピ"}」へ ・{" "}
        {PULL_REQUEST_STATUS_LABEL[pullRequest.status]} ・ {formatRelativeTime(pullRequest.created_at)}
      </Text>
    </Pressable>
  );
}

export default function Profile() {
  const router = useRouter();
  const { account, token, signOut, replaceAccount } = useAuth();
  const [tab, setTab] = useState<TabKey>("recipes");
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

  const recipes = data?.recipes ?? [];
  const lists: Record<TabKey, ReactElement[]> = {
    recipes: recipes.filter((recipe) => !recipe.is_fork).map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />),
    arrangements: recipes.filter((recipe) => recipe.is_fork).map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />),
    received: (data?.received ?? []).map((pr) => <ProposalRow key={pr.id} pullRequest={pr} showProposer />),
    sent: (data?.sent ?? []).map((pr) => <ProposalRow key={pr.id} pullRequest={pr} showProposer={false} />),
    followers: [<UserList key="followers" users={data?.followers ?? []} />],
    following: [<UserList key="following" users={data?.following ?? []} />],
  };
  const isEmpty: Record<TabKey, boolean> = {
    recipes: lists.recipes.length === 0,
    arrangements: lists.arrangements.length === 0,
    received: lists.received.length === 0,
    sent: lists.sent.length === 0,
    followers: (data?.followers ?? []).length === 0,
    following: (data?.following ?? []).length === 0,
  };
  const emptyText: Record<TabKey, string> = {
    recipes: "まだレシピがありません。",
    arrangements: "まだアレンジしたレシピがありません。",
    received: "まだ届いた提案はありません。",
    sent: "まだ送った提案はありません。",
    followers: "まだフォロワーはいません。",
    following: "まだだれもフォローしていません。",
  };
  const profile = data?.profile ?? account;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ProfileHeader
        profile={bioDraft === null ? profile : { ...profile, bio: null }}
        onPressAvatar={changeAvatar}
        isAvatarBusy={isAvatarBusy}
        activeStat={tab === "received" || tab === "sent" ? null : tab}
        onPressStat={(stat: ProfileStat) => stat !== "stars" && setTab(stat)}
        action={
          <Pressable onPress={handleSignOut}>
            <Text style={styles.signOut}>ログアウト</Text>
          </Pressable>
        }
        bioFooter={
          bioDraft === null ? (
            <Pressable style={styles.bioEdit} onPress={() => setBioDraft(profile.bio ?? "")}>
              <Text style={styles.bioEditText}>{profile.bio ? "自己紹介を編集" : "自己紹介を書く"}</Text>
            </Pressable>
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
                <Pressable onPress={() => setBioDraft(null)} disabled={isBioBusy}>
                  <Text style={styles.bioCancel}>やめる</Text>
                </Pressable>
                <Pressable style={styles.bioSave} onPress={saveBio} disabled={isBioBusy}>
                  <Text style={styles.bioSaveText}>保存</Text>
                </Pressable>
              </View>
            </View>
          )
        }
      />
      {message ? <Text style={styles.error}>{message}</Text> : null}

      <Pressable style={styles.kitchenLink} onPress={() => router.push("/tabs/kitchens")}>
        <Text style={styles.kitchenLinkText}>マイキッチン（自分の調理環境）を管理</Text>
      </Pressable>

      <SegmentedTabs tabs={TABS} value={tab} onChange={setTab} />
      {isLoading && !data ? <ActivityIndicator color={colors.primary} /> : null}
      <View style={styles.list}>
        {lists[tab]}
        {data && isEmpty[tab] ? <Text style={styles.empty}>{emptyText[tab]}</Text> : null}
      </View>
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
  kitchenLink: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.surfaceContainerLow,
  },
  kitchenLinkText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.roastedBean,
  },
  bioEdit: {
    alignSelf: "flex-start",
  },
  bioEditText: {
    fontSize: 12,
    color: colors.dustyRose,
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
  bioCancel: {
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  bioSave: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: colors.roastedBean,
  },
  bioSaveText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.linenCream,
  },
  signOut: {
    fontSize: 12,
    color: colors.error,
  },
  error: {
    fontSize: 12,
    color: colors.error,
    textAlign: "center",
  },
  list: {
    gap: 16,
  },
  listItem: {
    gap: 4,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surfaceContainerLow,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.onSurface,
  },
  listMeta: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  empty: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: "center",
    padding: 20,
  },
});
