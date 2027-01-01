import { useCallback } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
} from "react-native";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import {
  feedActionLabel,
  fetchHomeSections,
  formatRelativeTime,
} from "../../lib/api-recipe";
import type { ListRange } from "../../lib/api";
import type { ArrangeSuggestion, HomePageList } from "../../lib/api-schema";
import { useAuth } from "../../context/AuthContext";
import { useCreateArrangement } from "../../hooks/useCreateArrangement";
import { usePagedRequest } from "../../hooks/usePagedRequest";
import { RecipeCard, RecipeCarousel } from "../../components/recipe/RecipeList";
import { Section } from "../../components/ui/Section";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { rowsOrEmptyState } from "../../components/ui/EmptyState";
import type { IconName } from "../../components/ui/icons";
import {
  colors,
  componentStyles,
  hitSlopFor,
  iconSize,
  pressedStyles,
  spacing,
} from "../../theme";
import { Text } from "../../components/ui/Text";
import { Screen } from "../../components/ui/Screen";

const ARRANGE_REASON_ICON: Record<ArrangeSuggestion["reason"], IconName> = {
  nearby: "place",
  nationwide: "map",
  seen_long_ago: "history",
};

function arrangeReasonText({ reason, prefecture, last_viewed_at: lastViewedAt }: ArrangeSuggestion): string {
  if (reason === "seen_long_ago") return `${formatRelativeTime(lastViewedAt!)}に見たレシピ`;
  return reason === "nearby" ? `地元・${prefecture}の料理` : `${prefecture}の料理`;
}

export default function Home() {
  const router = useRouter();
  const { accessToken } = useAuth();
  const { createArrangement, arrangingRecipeId } = useCreateArrangement(accessToken);

  const fetchShownHomeSections = useCallback(
    (range: ListRange<HomePageList>) => fetchHomeSections(range, accessToken),
    [accessToken],
  );
  const { data: homeSections, isLoading, nextPartOf } = usePagedRequest(
    fetchShownHomeSections,
    "ホームを読み込めませんでした。",
  );

  const feedCards = homeSections?.feed_events.map((event) => (
    // The avatar opens the person and the text opens the recipe, side by side so neither sits inside the other.
    <Card key={event.id} style={styles.feedEvent}>
      <Pressable
        style={({ hovered, pressed }) => (hovered || pressed) && pressedStyles.dim}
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
        style={({ hovered, pressed }) => [
          styles.feedEventText,
          (hovered || pressed) && pressedStyles.dim,
        ]}
        onPress={() => router.push(`/tabs/recipe/${event.recipe.id}`)}
        accessibilityRole="link"
      >
        <Text preset="meta">
          {event.actor.username}さんが{feedActionLabel(event.kind)} ・{" "}
          {formatRelativeTime(event.created_at)}
        </Text>
        <Text preset="itemTitle" numberOfLines={2}>
          {event.recipe.title}
        </Text>
        {event.feed_note ? (
          <Text preset="meta" numberOfLines={2}>
            {event.feed_note}
          </Text>
        ) : null}
      </Pressable>
    </Card>
  ));

  const arrangeSuggestions = homeSections?.arrange_suggestions ?? [];
  const suggestionCards = arrangeSuggestions.map((suggestion) => {
    const { recipe, reason, latest_arrangement: latestArrangement } = suggestion;
    return (
      <RecipeCard
        key={recipe.id}
        recipe={recipe}
        icon={ARRANGE_REASON_ICON[reason]}
        meta={arrangeReasonText(suggestion)}
        trailing={
          <>
            <Button
              label="アレンジする"
              icon="fork-right"
              onPress={() => createArrangement(recipe.id)}
              isLoading={arrangingRecipeId === recipe.id}
              disabled={arrangingRecipeId !== null}
            />
            {latestArrangement && (
              <Button
                label="前のアレンジをアレンジする"
                variant="secondary"
                onPress={() => createArrangement(latestArrangement.id)}
                isLoading={arrangingRecipeId === latestArrangement.id}
                disabled={arrangingRecipeId !== null}
              />
            )}
          </>
        }
      />
    );
  });

  const feedRows = feedCards ? [<Section key="heading" title="フォロー中の動き" />, ...rowsOrEmptyState(feedCards, "group", "まだ動きはありません")] : [];

  return (
    <Screen preset="list" rows={feedRows} nextPart={nextPartOf("feed_events")}>
      <Pressable
        style={({ hovered, pressed }) => [componentStyles.inputBox, (hovered || pressed) && pressedStyles.dim]}
        onPress={() => router.push("/tabs/search")}
        accessibilityRole="search"
      >
        <MaterialIcons name="search" size={iconSize.md} color={colors.outline} />
        <Text preset="input" style={styles.searchPlaceholder}>
          レシピ名・材料・作者で検索
        </Text>
      </Pressable>

      {isLoading && <ActivityIndicator color={colors.roastedBean} />}

      {homeSections !== null && (
        <>
          <Section title="アレンジしよう">
            <RecipeCarousel
              cards={suggestionCards}
              emptyMessage="まだアレンジできるレシピがありません"
              nextPart={null}
            />
            {arrangeSuggestions.some(({ reason }) => reason === "nearby") && (
              <Text preset="meta" onPress={() => Linking.openURL("https://db-ip.com")} accessibilityRole="link">
                地元の推定: IP Geolocation by DB-IP
              </Text>
            )}
          </Section>

          <Section title="いま改良が進んでいるレシピ">
            <RecipeCarousel
              cards={homeSections.active_recipes.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
              emptyMessage="まだ改良中のレシピがありません"
              nextPart={nextPartOf("active_recipes")}
            />
          </Section>
          <Section title="人気のレシピ">
            <RecipeCarousel
              cards={homeSections.popular_recipes.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
              emptyMessage="まだ公開されたレシピがありません"
              nextPart={nextPartOf("popular_recipes")}
            />
          </Section>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchPlaceholder: {
    flex: 1,
    color: colors.outline,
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
