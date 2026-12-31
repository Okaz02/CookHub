import { StyleSheet, Text } from "react-native";
import * as Linking from "expo-linking";
import { useCreateArrangement } from "../../hooks/useCreateArrangement";
import { formatRelativeTime, type ArrangeSuggestion } from "../../lib/api-recipe";
import { textStyles } from "../../theme";
import { Button } from "../ui/Button";
import type { IconName } from "../ui/icons";
import { Section } from "../ui/Section";
import { RecipeList } from "./RecipeList";

type Props = {
  suggestions: ArrangeSuggestion[];
  accessToken: string | null;
};

const ICON_BY_REASON: Record<ArrangeSuggestion["reason"], IconName> = {
  nearby: "place",
  nationwide: "map",
  seen_long_ago: "history",
};

function suggestionReasonText({ reason, prefecture, last_viewed_at: lastViewedAt }: ArrangeSuggestion): string {
  if (reason === "seen_long_ago") return `${formatRelativeTime(lastViewedAt!)}に見たレシピ`;
  return reason === "nearby" ? `地元・${prefecture}の料理` : `${prefecture}の料理`;
}

export function ArrangeSuggestionSection({ suggestions, accessToken }: Props) {
  const { createArrangement, arrangingRecipeId } = useCreateArrangement(accessToken);
  const suggestionByRecipeId = new Map(suggestions.map((suggestion) => [suggestion.recipe.id, suggestion]));

  return (
    <Section title="アレンジしよう">
      <RecipeList
        recipes={suggestions.map((suggestion) => suggestion.recipe)}
        layout="carousel"
        emptyMessage="まだアレンジできるレシピがありません"
        optionsFor={(recipe) => {
          const suggestion = suggestionByRecipeId.get(recipe.id)!;
          const latestArrangement = suggestion.latest_arrangement;
          return {
            icon: ICON_BY_REASON[suggestion.reason],
            meta: suggestionReasonText(suggestion),
            trailing: (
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
            ),
          };
        }}
      />
      {suggestions.some(({ reason }) => reason === "nearby") && (
        <Text style={styles.locationCredit} onPress={() => Linking.openURL("https://db-ip.com")} accessibilityRole="link">
          地元の推定: IP Geolocation by DB-IP
        </Text>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  locationCredit: textStyles.meta,
});
