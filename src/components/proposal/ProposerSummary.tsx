import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors } from "../../theme";
import type { Proposer } from "../../lib/api-pull-request";
import { Avatar } from "../ui/Avatar";

type Props = {
  proposer: Proposer;
  isCompact?: boolean;
};

function acceptanceText(mergedCount: number, closedCount: number) {
  const decidedCount = mergedCount + closedCount;
  if (decidedCount === 0) return "まだ取り込み実績はありません";
  return `取り込まれた提案 ${mergedCount}/${decidedCount}件`;
}

export function ProposerSummary({ proposer, isCompact = false }: Props) {
  const router = useRouter();
  const proposerStats = proposer.stats;

  if (isCompact) {
    return (
      <View style={styles.compact}>
        <Avatar user={proposer} size={18} />
        <Text style={styles.compactText} numberOfLines={1}>
          {proposer.username}
          {proposerStats ? ` ・ ${acceptanceText(proposerStats.proposals_merged, proposerStats.proposals_closed)}` : ""}
        </Text>
      </View>
    );
  }

  return (
    <Pressable style={styles.card} onPress={() => router.push(`/tabs/user/${proposer.username}`)}>
      <View style={styles.header}>
        <Avatar user={proposer} size={40} />
        <View style={styles.headerText}>
          <Text style={styles.name}>{proposer.username}さんからの提案</Text>
          {proposerStats ? (
            <Text style={styles.acceptance}>{acceptanceText(proposerStats.proposals_merged, proposerStats.proposals_closed)}</Text>
          ) : null}
        </View>
      </View>
      {proposerStats ? (
        <View style={styles.stats}>
          <StatTile label="公開レシピ" count={proposerStats.recipes_count + proposerStats.arrangements_count} />
          <StatTile label="もらったいいね" count={proposerStats.stars_received} />
          <StatTile label="フォロワー" count={proposerStats.followers_count} />
          <StatTile label="見送られた提案" count={proposerStats.proposals_closed} />
        </View>
      ) : null}
    </Pressable>
  );
}

function StatTile({ label, count }: { label: string; count: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{count}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  compact: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  compactText: {
    flex: 1,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  card: {
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.surfaceContainerLow,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onSurface,
  },
  acceptance: {
    fontSize: 12,
    color: colors.mutedForest,
  },
  stats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  stat: {
    alignItems: "center",
    flex: 1,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.onSurface,
  },
  statLabel: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
  },
});
