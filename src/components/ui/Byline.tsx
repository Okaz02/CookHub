import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { hitSlopFor, iconSize, pressedStyles, textStyles, spacing } from "../../theme";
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
      <Text style={styles.text} numberOfLines={1}>
        <Text style={styles.name}>{user.username}</Text>
        {children ? <> ・ {children}</> : null}
      </Text>
    </>
  );
  if (!onPress) return <View style={[styles.byline, style]}>{content}</View>;
  return (
    <Pressable
      style={({ pressed }) => [styles.byline, pressed && pressedStyles.dim, style]}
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
    ...textStyles.meta,
    flexShrink: 1,
  },
  name: textStyles.metaStrong,
});
