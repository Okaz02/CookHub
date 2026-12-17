import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, textStyles } from "../../theme";
import { feedActionLabel, formatRelativeTime, type FeedEvent } from "../../lib/api-recipe";
import { Avatar } from "../ui/Avatar";
import { Card } from "../ui/Card";

// The avatar opens the person and the text opens the recipe, side by side so neither sits inside the other.
export function FeedEventRow({ event }: { event: FeedEvent }) {
  const router = useRouter();
  return (
    <Card>
      <View style={styles.row}>
        <Pressable onPress={() => router.push(`/tabs/user/${event.actor.username}`)} accessibilityRole="link" accessibilityLabel={event.actor.username}>
          <Avatar user={event.actor} size={24} />
        </Pressable>
        <Pressable style={styles.text} onPress={() => router.push(`/tabs/recipe/${event.recipe.id}`)} accessibilityRole="link">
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
    gap: 8,
  },
  text: {
    flex: 1,
    gap: 4,
  },
  note: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
});
