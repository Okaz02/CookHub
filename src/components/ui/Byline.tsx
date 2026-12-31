import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, hitSlopFor, iconSize, pressedStyles, spacing } from "../../theme";
import { Text } from "./Text";
import { Avatar } from "./Avatar";

type Props = {
  user: { username: string; avatar_url: string | null };
  children?: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function Byline({ user, children, onPress, style }: Props) {
  const content = (
    <>
      <Avatar user={user} />
      <Text preset="meta" style={styles.text} numberOfLines={1}>
        <Text style={styles.username}>{user.username}</Text>
        {children ? <> ・ {children}</> : null}
      </Text>
    </>
  );
  if (!onPress) return <View style={[styles.byline, style]}>{content}</View>;
  return (
    <Pressable
      style={({ hovered, pressed }) => [styles.byline, (hovered || pressed) && pressedStyles.dim, style]}
      onPress={onPress}
      hitSlop={hitSlopFor(iconSize.md)}
      accessibilityRole="link"
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  byline: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  text: {
    flexShrink: 1,
  },
  username: {
    color: colors.onSurface,
  },
});
