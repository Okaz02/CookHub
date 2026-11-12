import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import type { UserProfile } from "../lib/api-user";
import { Avatar } from "./Avatar";

type Props = {
  profile: Pick<UserProfile, "username" | "avatar_url"> & Partial<UserProfile>;
  onPressAvatar?: () => void;
  isAvatarBusy?: boolean;
  action?: ReactNode;
};

export function ProfileHeader({ profile, onPressAvatar, isAvatarBusy = false, action }: Props) {
  const stats = [
    { label: "レシピ", value: profile.recipes_count },
    { label: "アレンジ", value: profile.arrangements_count },
    { label: "いいね", value: profile.stars_received },
    { label: "フォロワー", value: profile.followers_count },
    { label: "フォロー中", value: profile.following_count },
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
      <View style={styles.stats}>
        {stats.map((stat) => (
          <View key={stat.label} style={styles.stat}>
            <Text style={styles.statValue}>{stat.value ?? "-"}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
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
  stats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  stat: {
    flex: 1,
    alignItems: "center",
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
