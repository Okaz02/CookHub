import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";
import {
  clampServings,
  formatIngredientAmount,
  getPortPreview,
  type PortOptions,
  type PortPreview,
  type RecipeId,
} from "../lib/api-recipe";
import { Button } from "./Button";
import { Chip, ChipRow } from "./Chip";
import { IconButton } from "./IconButton";
import { NutritionSummary } from "./NutritionSummary";

type Props = {
  recipeId: RecipeId;
  servings: number | null;
  token: string | null;
  forking: boolean;
  onFork: (port: PortOptions) => void;
};

// Shows the recipe for another number of people, as the API would write it, before making that arrangement.
export function PortPanel({ recipeId, servings, token, forking, onFork }: Props) {
  const [target, setTarget] = useState(servings ?? 2);
  const [grams, setGrams] = useState(false);
  const [preview, setPreview] = useState<PortPreview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getPortPreview(recipeId, { servings: servings ? target : null, grams }, token)
      .then((res) => {
        if (cancelled) return;
        setPreview(res.data);
        setError("");
      })
      .catch(() => !cancelled && setError("換算できませんでした。"));
    return () => {
      cancelled = true;
    };
  }, [recipeId, servings, target, grams, token]);

  const changed = (servings !== null && target !== servings) || grams;

  return (
    <View style={styles.panel}>
      {servings ? (
        <View style={styles.stepper}>
          <IconButton icon="remove" label="1人減らす" onPress={() => setTarget((n) => clampServings(n - 1))} />
          <Text style={styles.servings}>{target}人分</Text>
          <IconButton icon="add" label="1人増やす" onPress={() => setTarget((n) => clampServings(n + 1))} />
          {target !== servings ? <Text style={styles.hint}>（元は{servings}人分）</Text> : null}
        </View>
      ) : (
        <Text style={styles.hint}>このレシピには人数の記載が無いので、量は換算できません。</Text>
      )}
      <ChipRow>
        <Chip label="分量をgにそろえる" icon={grams ? "check" : undefined} selected={grams} onPress={() => setGrams((on) => !on)} />
      </ChipRow>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!preview && !error ? <ActivityIndicator color={colors.roastedBean} /> : null}
      {preview ? (
        <>
          <View>
            {preview.ingredients.map((item, index) => (
              <View key={item.id ?? index} style={styles.row}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.amount}>{formatIngredientAmount(item) || "適量"}</Text>
              </View>
            ))}
          </View>
          <NutritionSummary nutrition={preview.nutrition} />
          <Text style={styles.hint}>
            大さじ・小さじは量に合わせて選び直し、1/4刻みに丸めます。gにそろえるのは食品成分表で重さが分かる材料だけです。
          </Text>
        </>
      ) : null}

      <Button
        label={servings && target !== servings ? `${target}人分のアレンジを作る` : "この分量でアレンジを作る"}
        icon="fork-right"
        onPress={() => onFork({ servings: servings ? target : null, grams })}
        loading={forking}
        disabled={!changed}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.surfaceContainerLow,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  servings: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.onSurface,
  },
  row: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceContainerHigh,
  },
  name: {
    flexBasis: "55%",
    flexShrink: 1,
    fontSize: 14,
    color: colors.onSurface,
  },
  amount: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurfaceVariant,
  },
  error: {
    fontSize: 12,
    color: colors.error,
  },
  button: {
    alignSelf: "flex-start",
  },
});
