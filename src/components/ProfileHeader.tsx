import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import type { UserProfile } from "../lib/api-user";
import { Avatar } from "./Avatar";

export type ProfileStat = "recipes" | "arrangements" | "stars" | "followers" | "following";

type Props = {
  profile: Pick<UserProfile, "username" | "avatar_url"> & Partial<UserProfile>;
  onPressAvatar?: () => void;
  isAvatarBusy?: boolean;
  action?: ReactNode;
  bioFooter?: ReactNode;
  activeStat?: ProfileStat | null;
  onPressStat?: (stat: ProfileStat) => void;
};

export function ProfileHeader({ profile, onPressAvatar, isAvatarBusy = false, action, bioFooter, activeStat, onPressStat }: Props) {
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
        {stats.map((stat) => (
          <Pressable
            key={stat.key}
            style={[styles.stat, stat.key === activeStat && styles.statActive]}
            onPress={() => onPressStat?.(stat.key)}
            disabled={!onPressStat || stat.key === "stars"}
          >
            <Text style={styles.statValue}>{stat.value ?? "-"}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </Pressable>
        ))}
      </View>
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
    paddingVertical: 4,
    borderRadius: 10,
  },
  statActive: {
    backgroundColor: colors.surfaceContainerHigh,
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
