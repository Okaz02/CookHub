import { useCallback } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
} from "react-native";
import { useRouter } from "expo-router";
import {
  feedActionLabel,
  fetchHomeSections,
  formatRelativeTime,
} from "../../lib/api-recipe";
import { useAuth } from "../../context/AuthContext";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { ArrangeSuggestionSection } from "../../components/recipe/ArrangeSuggestionSection";
import { RecipeList } from "../../components/recipe/RecipeList";
import { Section } from "../../components/ui/Section";
import { Avatar } from "../../components/ui/Avatar";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { SearchInput } from "../../components/ui/SearchInput";
import {
  colors,
  hitSlopFor,
  iconSize,
  pressedStyles,
  textStyles,
  spacing,
} from "../../theme";

export default function Home() {
  const router = useRouter();
  const { accessToken } = useAuth();

  const fetchShownHomeSections = useCallback(
    () => fetchHomeSections(accessToken),
    [accessToken],
  );
  const { data: homeSections, isLoading } = useFocusedRequest(
    fetchShownHomeSections,
    "ホームを読み込めませんでした。",
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <SearchInput
        icon="search"
        placeholder="レシピ名・材料・作者で検索"
        onPress={() => router.push("/tabs/search")}
      />

      {isLoading && <ActivityIndicator color={colors.roastedBean} />}

      {homeSections !== null && (
        <>
          <Section title="フォロー中の動き">
            {homeSections.feed_events.map((event) => (
              // The avatar opens the person and the text opens the recipe, side by side so neither sits inside the other.
              <Card key={event.id} style={styles.feedEvent}>
                <Pressable
                  style={({ pressed }) => pressed && pressedStyles.dim}
                  onPress={() =>
                    router.push({ pathname: "/tabs/user/[username]", params: { username: event.actor.username } })
                  }
                  hitSlop={hitSlopFor(iconSize.md)}
                  accessibilityRole="link"
                  accessibilityLabel={event.actor.username}
                >
                  <Avatar user={event.actor} />
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.feedEventText,
                    pressed && pressedStyles.dim,
                  ]}
                  onPress={() => router.push(`/tabs/recipe/${event.recipe.id}`)}
                  accessibilityRole="link"
                >
                  <Text style={textStyles.meta}>
                    {event.actor.username}さんが{feedActionLabel(event.kind)} ・{" "}
                    {formatRelativeTime(event.created_at)}
                  </Text>
                  <Text style={textStyles.itemTitle} numberOfLines={2}>
                    {event.recipe.title}
                  </Text>
                  {event.feed_note ? (
                    <Text style={textStyles.meta} numberOfLines={2}>
                      {event.feed_note}
                    </Text>
                  ) : null}
                </Pressable>
              </Card>
            ))}
            {homeSections.feed_events.length === 0 && (
              <EmptyState icon="group">まだ動きはありません</EmptyState>
            )}
          </Section>

          <ArrangeSuggestionSection suggestions={homeSections.arrange_suggestions} accessToken={accessToken} />

          <Section title="いま改良が進んでいるレシピ">
            <RecipeList
              recipes={homeSections.active_recipes}
              layout="carousel"
              emptyMessage="まだ改良中のレシピがありません"
            />
          </Section>
          <Section title="人気のレシピ">
            <RecipeList
              recipes={homeSections.popular_recipes}
              layout="carousel"
              emptyMessage="まだ公開されたレシピがありません"
            />
          </Section>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
  feedEvent: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  feedEventText: {
    flex: 1,
    gap: spacing.xs,
  },
});
