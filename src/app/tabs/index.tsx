import { useCallback } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import {
  feedActionLabel,
  userWrittenFeedMessage,
  formatRelativeTime,
  fetchActiveRecipes,
  fetchFeedEvents,
  fetchPopularRecipes,
  type FeedEvent,
} from "../../lib/api-recipe";
import { useAuth } from "../../context/AuthContext";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { RecipeCarousel } from "../../components/recipe/RecipeCarousel";
import { Avatar } from "../../components/ui/Avatar";
import { SearchBar } from "../../components/search/SearchBar";
import { EmptyState } from "../../components/ui/EmptyState";
import { colors, textStyles } from "../../theme";

export default function Home() {
  const router = useRouter();
  const { token } = useAuth();

  const fetchHome = useCallback(
    () =>
      Promise.all([
        token ? fetchFeedEvents(token).then((apiResponse) => apiResponse.data) : Promise.resolve<FeedEvent[]>([]),
        fetchActiveRecipes(token).then((apiResponse) => apiResponse.data),
        fetchPopularRecipes(token).then((apiResponse) => apiResponse.data),
      ]).then(([feed, active, popular]) => ({ feed, active, popular })),
    [token]
  );
  const { data, isLoading } = useFocusedRequest(fetchHome);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <SearchBar onPressInput={() => router.push("/tabs/search")} />

      {isLoading && !data ? <ActivityIndicator color={colors.roastedBean} /> : null}

      {data ? (
        <>
          <View style={styles.section}>
            <Text style={textStyles.heading}>フォロー中の動き</Text>
            {data.feed.map((event) => {
              const message = userWrittenFeedMessage(event.message);
              return (
                <Pressable key={event.id} style={styles.event} onPress={() => router.push(`/tabs/recipe/${event.recipe.id}`)}>
                  <Pressable onPress={() => router.push(`/tabs/user/${event.actor.username}`)}>
                    <Avatar user={event.actor} size={36} />
                  </Pressable>
                  <View style={styles.eventText}>
                    <Text style={textStyles.meta}>
                      {event.actor.username}さんが{feedActionLabel(event.kind)} ・ {formatRelativeTime(event.created_at)}
                    </Text>
                    <Text style={textStyles.itemTitle} numberOfLines={2}>
                      {event.recipe.title}
                    </Text>
                    {message ? (
                      <Text style={styles.eventMessage} numberOfLines={2}>
                        {message}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
            {data.feed.length === 0 ? (
              <EmptyState icon="group" title="まだ動きはありません" body="気になる作者をフォローすると、ここに更新が届きます" />
            ) : null}
          </View>

          <RecipeCarousel title="いま改良が進んでいるレシピ" recipes={data.active} emptyMessage="まだ改良中のレシピがありません" />
          <RecipeCarousel title="人気のレシピ" recipes={data.popular} emptyMessage="まだ公開されたレシピがありません" />
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    gap: 28,
    padding: 20,
  },
  section: {
    gap: 12,
  },
  event: {
    flexDirection: "row",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.surfaceContainerLow,
  },
  eventText: {
    flex: 1,
    gap: 4,
  },
  eventMessage: {
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
});
