import { useMemo, useState, type ReactElement } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../context/AuthContext";
import { formatRelativeTime, getMyRecipes } from "../../lib/api-recipe";
import { getMyPullRequests, getReceivedPullRequests, PULL_REQUEST_STATUS_LABEL, type PullRequest } from "../../lib/api-pull-request";
import { getUserProfile, updateAvatar, uploadImage } from "../../lib/api-user";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { RecipeCard } from "../../components/RecipeCard";
import { ProfileHeader } from "../../components/ProfileHeader";
import { ProposerSummary } from "../../components/ProposerSummary";
import { SegmentedTabs } from "../../components/SegmentedTabs";
import { colors } from "../../theme";

type TabKey = "recipes" | "arrangements" | "received" | "sent";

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

  const fetchProfile = useMemo(
    () =>
      token && account
        ? () =>
            Promise.all([
              getUserProfile(account.username, token).then((res) => res.data),
              getMyRecipes(token).then((res) => res.data),
              getReceivedPullRequests(token).then((res) => res.data),
              getMyPullRequests(token).then((res) => res.data),
            ]).then(([profile, recipes, received, sent]) => ({ profile, recipes, received, sent }))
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
      const res = await updateAvatar(url, token);
      replaceAccount(res.data);
      setData((prev) => prev && { ...prev, profile: { ...prev.profile, avatar_url: url } });
    } catch {
      setMessage("アイコンを変更できませんでした。");
    } finally {
      setIsAvatarBusy(false);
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
  };
  const emptyText: Record<TabKey, string> = {
    recipes: "まだレシピがありません。",
    arrangements: "まだアレンジしたレシピがありません。",
    received: "まだ届いた提案はありません。",
    sent: "まだ送った提案はありません。",
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ProfileHeader
        profile={data?.profile ?? account}
        onPressAvatar={changeAvatar}
        isAvatarBusy={isAvatarBusy}
        action={
          <Pressable onPress={handleSignOut}>
            <Text style={styles.signOut}>ログアウト</Text>
          </Pressable>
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
        {data && lists[tab].length === 0 ? <Text style={styles.empty}>{emptyText[tab]}</Text> : null}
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
