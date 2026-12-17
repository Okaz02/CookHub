import { useCallback } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { fetchHomeSections } from "../../lib/api-recipe";
import { useAuth } from "../../context/AuthContext";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { RecipeList } from "../../components/recipe/RecipeList";
import { Section } from "../../components/ui/Section";
import { FeedEventRow } from "../../components/feed/FeedEventRow";
import { SearchBar } from "../../components/search/SearchBar";
import { EmptyState } from "../../components/ui/EmptyState";
import { colors, textStyles, spacing } from "../../theme";

export default function Home() {
  const router = useRouter();
  const { accessToken } = useAuth();

  const fetchShownHomeSections = useCallback(
    () =>
      fetchHomeSections(accessToken).then((apiResponse) => apiResponse.data),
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
      <SearchBar onPressInput={() => router.push("/tabs/search")} />

      {isLoading && !homeSections ? (
        <ActivityIndicator color={colors.roastedBean} />
      ) : null}

      {homeSections ? (
        <>
          <View style={styles.section}>
            <Text style={textStyles.heading}>フォロー中の動き</Text>
            {homeSections.feed_events.map((event) => (
              <FeedEventRow key={event.id} event={event} />
            ))}
            {homeSections.feed_events.length === 0 ? (
              <EmptyState icon="group">まだ動きはありません</EmptyState>
            ) : null}
          </View>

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
    gap: spacing.lg,
    padding: spacing.xl,
  },
  section: {
    gap: spacing.sm,
  },
});
