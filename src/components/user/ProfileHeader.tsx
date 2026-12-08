import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import type { UserProfile } from "../../lib/api-user";
import { Avatar } from "../ui/Avatar";

// What this user made, switched below the header. Likes and follows open pages of their own.
export type ProfileStat = "recipes" | "arrangements";

export type ExtraStat<K extends string> = { key: K; label: string; count: number };

type Props<K extends string> = {
  profile: Pick<UserProfile, "username" | "avatar_url"> & Partial<UserProfile>;
  onPressAvatar?: () => void;
  isAvatarBusy?: boolean;
  action?: ReactNode;
  bioFooter?: ReactNode;
  selectedStat: NoInfer<ProfileStat | K>;
  onSelect: (key: NoInfer<ProfileStat | K>) => void;
  extraStats?: ExtraStat<K>[];
};

// The counts of what the user made double as the switch for the list below the header.
export function ProfileHeader<K extends string = never>({
  profile,
  onPressAvatar,
  isAvatarBusy = false,
  action,
  bioFooter,
  selectedStat,
  onSelect,
  extraStats = [],
}: Props<K>) {
  const router = useRouter();
  const recipeStats: { key: ProfileStat | K; label: string; count: number | undefined }[] = [
    { key: "recipes", label: "レシピ", count: profile.recipes_count },
    { key: "arrangements", label: "アレンジ", count: profile.arrangements_count },
    ...extraStats,
  ];
  const userPagePath = `/tabs/user/${profile.username}`;
  const socialLinks: { label: string; count: number | undefined; href: Href }[] = [
    { label: "いいね", count: profile.stars_received, href: `${userPagePath}/stars` as Href },
    { label: "フォロワー", count: profile.followers_count, href: `${userPagePath}/followers` as Href },
    { label: "フォロー中", count: profile.following_count, href: `${userPagePath}/following` as Href },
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
        <View style={styles.identity}>
          <Text style={styles.name}>{profile.username}</Text>
          <View style={styles.social}>
            {socialLinks.map((socialLink) => (
              <Pressable key={socialLink.label} onPress={() => router.push(socialLink.href)} hitSlop={4} accessibilityRole="link">
                <Text style={styles.socialText}>
                  <Text style={styles.socialValue}>{socialLink.count ?? "-"}</Text> {socialLink.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        {action}
      </View>
      {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}
      {bioFooter}
      <View style={styles.stats}>
        {recipeStats.map((stat) => {
          const isSelected = stat.key === selectedStat;
          return (
            <Pressable key={stat.key} style={styles.stat} onPress={() => onSelect(stat.key)}>
              <Text style={[styles.statValue, isSelected && styles.selectedText]}>{stat.count ?? "-"}</Text>
              <Text style={[styles.statLabel, isSelected && styles.selectedText]} numberOfLines={1}>
                {stat.label}
              </Text>
              <View style={[styles.indicator, isSelected && styles.indicatorActive]} />
            </Pressable>
          );
        })}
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
  identity: {
    flex: 1,
    gap: 4,
  },
  social: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 12,
  },
  socialText: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  socialValue: {
    fontWeight: "700",
    color: colors.onSurface,
  },
  name: {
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
    fontSize: 12,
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
});
