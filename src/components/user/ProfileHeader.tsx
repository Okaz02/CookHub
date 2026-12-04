import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import type { UserProfile } from "../../lib/api-user";
import { Avatar } from "../ui/Avatar";

// What this user made, switched below the header. Likes and follows open pages of their own.
export type ProfileStat = "recipes" | "arrangements";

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

// The counts of what the user made double as the switch for the list below the header.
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
  const router = useRouter();
  const stats: { key: ProfileStat | K; label: string; value: number | undefined }[] = [
    { key: "recipes", label: "レシピ", value: profile.recipes_count },
    { key: "arrangements", label: "アレンジ", value: profile.arrangements_count },
    ...extraStats,
  ];
  const base = `/tabs/user/${profile.username}`;
  const social: { label: string; value: number | undefined; href: Href }[] = [
    { label: "いいね", value: profile.stars_received, href: `${base}/stars` as Href },
    { label: "フォロワー", value: profile.followers_count, href: `${base}/followers` as Href },
    { label: "フォロー中", value: profile.following_count, href: `${base}/following` as Href },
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
            {social.map((item) => (
              <Pressable key={item.label} onPress={() => router.push(item.href)} hitSlop={4} accessibilityRole="link">
                <Text style={styles.socialText}>
                  <Text style={styles.socialValue}>{item.value ?? "-"}</Text> {item.label}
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
        {stats.map((stat) => {
          const selected = stat.key === active;
          return (
            <Pressable key={stat.key} style={styles.stat} onPress={() => onSelect(stat.key)}>
              <Text style={[styles.statValue, selected && styles.selectedText]}>{stat.value ?? "-"}</Text>
              <Text style={[styles.statLabel, selected && styles.selectedText]} numberOfLines={1}>
                {stat.label}
              </Text>
              <View style={[styles.indicator, selected && styles.indicatorActive]} />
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
