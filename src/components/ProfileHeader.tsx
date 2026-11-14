import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import type { UserProfile } from "../lib/api-user";
import { Avatar } from "./Avatar";

export type ProfileStat = "recipes" | "arrangements" | "stars" | "followers" | "following";

export type ExtraStat<K extends string> = { key: K; label: string; value: number };

type Props<K extends string> = {
  profile: Pick<UserProfile, "username" | "avatar_url"> & Partial<UserProfile>;
  onPressAvatar?: () => void;
  isAvatarBusy?: boolean;
  action?: ReactNode;
  bioFooter?: ReactNode;
  active: NoInfer<ProfileStat | K>;
  onSelect: (key: NoInfer<ProfileStat | K>) => void;
  extraStats?: ExtraStat<K>[];
};

// The stats double as the switch for the list shown below the header.
export function ProfileHeader<K extends string = never>({
  profile,
  onPressAvatar,
  isAvatarBusy = false,
  action,
  bioFooter,
  active,
  onSelect,
  extraStats = [],
}: Props<K>) {
  const stats: { key: ProfileStat; label: string; value: number | undefined }[] = [
    { key: "recipes", label: "レシピ", value: profile.recipes_count },
    { key: "arrangements", label: "アレンジ", value: profile.arrangements_count },
    { key: "stars", label: "いいね", value: profile.stars_received },
    { key: "followers", label: "フォロワー", value: profile.followers_count },
    { key: "following", label: "フォロー中", value: profile.following_count },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.main}>
        <Pressable onPress={onPressAvatar} disabled={!onPressAvatar || isAvatarBusy}>
          <Avatar user={profile} size={72} />
          {onPressAvatar ? (
            <View style={styles.avatarBadge}>
              {isAvatarBusy ? (
                <ActivityIndicator size="small" color={colors.linenCream} />
              ) : (
                <MaterialIcons name="photo-camera" size={14} color={colors.linenCream} />
              )}
            </View>
          ) : null}
        </Pressable>
        <Text style={styles.name}>{profile.username}</Text>
        {action}
      </View>
      {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}
      {bioFooter}
      <View style={styles.stats}>
        {stats.map((stat) => {
          const selected = stat.key === active;
          return (
            <Pressable key={stat.key} style={styles.stat} onPress={() => onSelect(stat.key)}>
              <Text style={[styles.statValue, selected && styles.selectedText]}>{stat.value ?? "-"}</Text>
              <Text style={[styles.statLabel, selected && styles.selectedText]}>{stat.label}</Text>
              <View style={[styles.indicator, selected && styles.indicatorActive]} />
            </Pressable>
          );
        })}
      </View>
      {extraStats.length > 0 ? (
        <View style={styles.extras}>
          {extraStats.map((stat) => {
            const selected = stat.key === active;
            return (
              <Pressable key={stat.key} style={[styles.extra, selected && styles.extraActive]} onPress={() => onSelect(stat.key)}>
                <Text style={[styles.extraText, selected && styles.extraTextActive]}>
                  {stat.label} {stat.value}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 16,
    padding: 20,
    borderRadius: 20,
    backgroundColor: colors.surfaceContainerLowest,
  },
  main: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  avatarBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.roastedBean,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    flex: 1,
    fontSize: 20,
    fontWeight: "700",
    color: colors.onSurface,
  },
  bio: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.onSurface,
  },
  stats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  stat: {
    flex: 1,
    alignItems: "center",
    gap: 2,
    paddingTop: 4,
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
  selectedText: {
    color: colors.roastedBean,
    fontWeight: "700",
  },
  indicator: {
    width: 24,
    height: 3,
    marginTop: 4,
    borderRadius: 2,
  },
  indicatorActive: {
    backgroundColor: colors.roastedBean,
  },
  extras: {
    flexDirection: "row",
    gap: 8,
  },
  extra: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  extraActive: {
    borderColor: colors.roastedBean,
    backgroundColor: colors.roastedBean,
  },
  extraText: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  extraTextActive: {
    color: colors.linenCream,
    fontWeight: "700",
  },
});
