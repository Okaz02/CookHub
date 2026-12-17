import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, textStyles, spacing } from "../../theme";
import type { Proposer } from "../../lib/api-pull-request";
import { Avatar } from "../ui/Avatar";
import { StatTile } from "../ui/StatTile";
import { Card } from "../ui/Card";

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
        <Avatar user={proposer} size={24} />
        <Text style={styles.compactText} numberOfLines={1}>
          {proposer.username}
          {proposerStats ? ` ・ ${acceptanceText(proposerStats.proposals_merged, proposerStats.proposals_closed)}` : ""}
        </Text>
      </View>
    );
  }

  return (
    <Pressable onPress={() => router.push(`/tabs/user/${proposer.username}`)} accessibilityRole="button">
      <Card>
        <View style={styles.proposerSummary}>
          <View style={styles.header}>
            <Avatar user={proposer} size={24} />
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
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  compact: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  compactText: {
    ...textStyles.meta,
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  headerText: {
    flex: 1,
    gap: spacing.xxs,
  },
  name: textStyles.bodyStrong,
  acceptance: {
    ...textStyles.meta,
    color: colors.mutedForest,
  },
  stats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  proposerSummary: {
    gap: spacing.md,
  },
});
