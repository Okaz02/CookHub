import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { hitSlopFor, iconSize, pressedStyles, textStyles, spacing } from "../../theme";
import { feedActionLabel, formatRelativeTime, type FeedEvent } from "../../lib/api-recipe";
import { Avatar } from "../ui/Avatar";
import { Card } from "../ui/Card";

// The avatar opens the person and the text opens the recipe, side by side so neither sits inside the other.
export function FeedEventRow({ event }: { event: FeedEvent }) {
  const router = useRouter();
  return (
    <Card>
      <View style={styles.row}>
        <Pressable
          style={({ pressed }) => pressed && pressedStyles.dim}
          onPress={() => router.push(`/tabs/user/${event.actor.username}`)}
          hitSlop={hitSlopFor(iconSize.md)}
          accessibilityRole="link"
          accessibilityLabel={event.actor.username}
        >
          <Avatar user={event.actor} />
        </Pressable>
        <Pressable style={({ pressed }) => [styles.text, pressed && pressedStyles.dim]} onPress={() => router.push(`/tabs/recipe/${event.recipe.id}`)} accessibilityRole="link">
          <Text style={textStyles.meta}>
            {event.actor.username}さんが{feedActionLabel(event.kind)} ・ {formatRelativeTime(event.created_at)}
          </Text>
          <Text style={textStyles.itemTitle} numberOfLines={2}>
            {event.recipe.title}
          </Text>
          {event.feed_note ? (
            <Text style={styles.note} numberOfLines={2}>
              {event.feed_note}
            </Text>
          ) : null}
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  text: {
    flex: 1,
    gap: spacing.xs,
  },
  note: textStyles.meta,
});
