import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors } from "../../theme";
import type { Proposer } from "../../lib/api-pull-request";
import { Avatar } from "../ui/Avatar";

type Props = {
  proposer: Proposer;
  compact?: boolean;
};

function acceptanceText(merged: number, closed: number) {
  const decided = merged + closed;
  if (decided === 0) return "まだ取り込み実績はありません";
  return `取り込まれた提案 ${merged}/${decided}件`;
}

export function ProposerSummary({ proposer, compact = false }: Props) {
  const router = useRouter();
  const stats = proposer.stats;

  if (compact) {
    return (
      <View style={styles.compact}>
        <Avatar user={proposer} size={18} />
        <Text style={styles.compactText} numberOfLines={1}>
          {proposer.username}
          {stats ? ` ・ ${acceptanceText(stats.proposals_merged, stats.proposals_closed)}` : ""}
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
          {stats ? (
            <Text style={styles.acceptance}>{acceptanceText(stats.proposals_merged, stats.proposals_closed)}</Text>
          ) : null}
        </View>
      </View>
      {stats ? (
        <View style={styles.stats}>
          <Stat label="公開レシピ" value={stats.recipes_count + stats.arrangements_count} />
          <Stat label="もらったいいね" value={stats.stars_received} />
          <Stat label="フォロワー" value={stats.followers_count} />
          <Stat label="見送られた提案" value={stats.proposals_closed} />
        </View>
      ) : null}
    </Pressable>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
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
