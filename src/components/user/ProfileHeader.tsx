import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import { colors, controlHeight, hitSlopFor, pressedStyles, spacing } from "../../theme";
import { Text } from "../ui/Text";
import type { UserProfile } from "../../lib/api-user";
import { Avatar } from "../ui/Avatar";
import { ImageBadge } from "../ui/ImageBadge";
import { StatTile } from "../ui/StatTile";
import { Card } from "../ui/Card";
import { LikeCount } from "../recipe/RecipeList";

export type ProfileStat = "original_recipes" | "arrangements";

type Props<K extends string> = {
  profile: Pick<UserProfile, "username" | "avatar_url"> & Partial<UserProfile>;
  onPressAvatar?: () => void;
  isAvatarBusy?: boolean;
  action?: ReactNode;
  children?: ReactNode;
  selectedStat: NoInfer<ProfileStat | K>;
  onSelect: (key: NoInfer<ProfileStat | K>) => void;
  extraStats?: { key: K; label: string; count: number }[];
};

function peopleCount(count: number | undefined, label: string) {
  return (
    <Text preset="meta">
      <Text style={styles.socialValue}>{count ?? "-"}</Text> {label}
    </Text>
  );
}

export function ProfileHeader<K extends string = never>({
  profile,
  onPressAvatar,
  isAvatarBusy = false,
  action,
  children,
  selectedStat,
  onSelect,
  extraStats = [],
}: Props<K>) {
  const router = useRouter();
  const recipeStats: { key: ProfileStat | K; label: string; count: number | undefined }[] = [
    { key: "original_recipes", label: "レシピ", count: profile.recipes_count },
    { key: "arrangements", label: "アレンジ", count: profile.arrangements_count },
    ...extraStats,
  ];
  const userPageParams = { username: profile.username };
  const socialLinks: { key: string; content: ReactNode; href: Href }[] = [
    { key: "stars", content: <LikeCount count={profile.stars_received} />, href: { pathname: "/tabs/user/[username]/stars", params: userPageParams } },
    { key: "followers", content: peopleCount(profile.followers_count, "フォロワー"), href: { pathname: "/tabs/user/[username]/followers", params: userPageParams } },
    { key: "following", content: peopleCount(profile.following_count, "フォロー中"), href: { pathname: "/tabs/user/[username]/following", params: userPageParams } },
  ];

  return (
    <Card style={styles.profileSummary}>
      <View style={styles.main}>
        {onPressAvatar ? (
          <Pressable
            style={({ hovered, pressed }) => (hovered || pressed) && pressedStyles.dim}
            onPress={onPressAvatar}
            disabled={isAvatarBusy}
            accessibilityRole="button"
            accessibilityLabel="アイコンを変更"
            accessibilityState={{ disabled: isAvatarBusy, busy: isAvatarBusy }}
          >
            <Avatar user={profile} size="lg" />
            <ImageBadge icon="photo-camera" isBusy={isAvatarBusy} style={styles.avatarBadge} />
          </Pressable>
        ) : (
          <Avatar user={profile} size="lg" />
        )}
        <View style={styles.identity}>
          <Text preset="title">{profile.username}</Text>
          <View style={styles.social}>
            {socialLinks.map((socialLink) => (
              <Pressable
                key={socialLink.key}
                style={({ hovered, pressed }) => [styles.socialLink, (hovered || pressed) && pressedStyles.dim]}
                onPress={() => router.push(socialLink.href)}
                hitSlop={hitSlopFor(controlHeight.sm)}
                accessibilityRole="link"
              >
                {socialLink.content}
              </Pressable>
            ))}
          </View>
        </View>
        {action}
      </View>
      {profile.bio ? <Text preset="body">{profile.bio}</Text> : null}
      {children}
      <View style={styles.stats}>
        {recipeStats.map((stat) => (
          <StatTile key={stat.key} label={stat.label} count={stat.count} isSelected={stat.key === selectedStat} onPress={() => onSelect(stat.key)} />
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  profileSummary: {
    gap: spacing.lg,
  },
  main: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  avatarBadge: {
    position: "absolute",
    right: -spacing.xxs,
    bottom: -spacing.xxs,
  },
  identity: {
    flex: 1,
    gap: spacing.xs,
  },
  social: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: spacing.md,
  },
  socialLink: {
    minHeight: controlHeight.sm,
    justifyContent: "center",
  },
  socialValue: {
    color: colors.onSurface,
  },
  stats: {
    flexDirection: "row",
  },
});
