import { useMemo, useState } from "react";
import { toast } from "sonner-native";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { TextField } from "../../components/ui/TextField";
import { FormScope } from "../../components/form/FormScope";
import { Stack } from "expo-router/stack";
import { useAuth } from "../../context/AuthContext";
import { deleteKitchen, fetchMyKitchens, saveKitchen, type Kitchen, type KitchenInput } from "../../lib/api-user";
import { errorReason } from "../../lib/api";
import { confirmAction } from "../../lib/confirm";
import { kitchenSchema } from "../../lib/form-schemas";
import { useValidatedForm } from "../../hooks/useValidatedForm";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { KitchenCard } from "../../components/user/KitchenCard";
import { TagInput } from "../../components/form/TagInput";
import { Button } from "../../components/ui/Button";
import { ServingsStepper } from "../../components/form/ServingsStepper";
import { colors, textStyles, spacing } from "../../theme";
import { Card } from "../../components/ui/Card";

const EMPTY_KITCHEN_INPUT: KitchenInput = { name: "", servings: 2, tools: [] };

export default function Kitchens() {
  const { accessToken } = useAuth();
  const fetchKitchenList = useMemo(() => (accessToken ? () => fetchMyKitchens(accessToken).then((apiResponse) => apiResponse.data) : null), [accessToken]);
  const { data: loadedKitchens, isLoading, setData: setLoadedKitchens } = useFocusedRequest(fetchKitchenList, "マイキッチンを読み込めませんでした。");
  const kitchens = loadedKitchens ?? [];

  const [editingKitchenId, setEditingKitchenId] = useState<number | "new" | null>(null);
  const kitchenForm = useValidatedForm<KitchenInput>(kitchenSchema, EMPTY_KITCHEN_INPUT);

  function startEdit(kitchen: Kitchen | null) {
    if (kitchen) {
      const { id, ...kitchenFields } = kitchen;
      setEditingKitchenId(id);
      kitchenForm.reset(kitchenFields);
    } else {
      setEditingKitchenId("new");
      kitchenForm.reset({ ...EMPTY_KITCHEN_INPUT, name: kitchens.length === 0 ? "自宅" : "" });
    }
  }

  async function saveEditingKitchen(kitchenInput: KitchenInput) {
    if (!accessToken || editingKitchenId === null) return;
    try {
      const saveResponse = await saveKitchen({ ...kitchenInput, ...(editingKitchenId === "new" ? {} : { id: editingKitchenId }) }, accessToken);
      setLoadedKitchens((previousKitchens) => {
        const currentKitchens = previousKitchens ?? [];
        return editingKitchenId === "new" ? [...currentKitchens, saveResponse.data] : currentKitchens.map((existingKitchen) => (existingKitchen.id === saveResponse.data.id ? saveResponse.data : existingKitchen));
      });
      setEditingKitchenId(null);
    } catch (error) {
      toast.error("キッチンを保存できませんでした。", { description: errorReason(error) });
    }
  }

  async function deleteEditingKitchen() {
    if (!accessToken || typeof editingKitchenId !== "number") return;
    if (!(await confirmAction("このキッチンを削除しますか？", kitchenForm.getValues("name"), "削除する"))) return;
    try {
      await deleteKitchen(editingKitchenId, accessToken);
      setLoadedKitchens((previousKitchens) => (previousKitchens ?? []).filter((existingKitchen) => existingKitchen.id !== editingKitchenId));
      setEditingKitchenId(null);
    } catch (error) {
      toast.error("キッチンを削除できませんでした。", { description: errorReason(error) });
    }
  }

  return (
    <KeyboardAwareScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bottomOffset={spacing.xxxl}>
      <Stack.Screen options={{ title: "マイキッチン" }} />
      <Text style={styles.lead}>登録した環境を検索で選ぶと、その環境で作れるレシピだけが出ます。</Text>

      {isLoading && !loadedKitchens ? <ActivityIndicator color={colors.roastedBean} /> : null}
      <View style={styles.cards}>
        {kitchens.map((kitchen) => (
          <KitchenCard key={kitchen.id} kitchen={kitchen} isSelected={editingKitchenId === kitchen.id} onPress={() => startEdit(kitchen)} />
        ))}
        <Button label="マイキッチンを登録" icon="add" variant="dashed" onPress={() => startEdit(null)} />
      </View>

      {editingKitchenId !== null ? (
        <FormScope form={kitchenForm}>
          <Card>
            <View style={styles.kitchenFields}>
              <Text style={styles.formTitle}>{editingKitchenId === "new" ? "新しいキッチン" : "キッチンを編集"}</Text>

              <Text style={styles.label}>名前</Text>
              <TextField name="name" placeholder="例: 自宅、実家、キャンプ" maxLength={50} />

              <Text style={styles.label}>ふだん作る人数</Text>
              <ServingsStepper name="servings" />

              <Text style={styles.label}>持っている器具</Text>
              <TagInput name="tools" placeholder="IH、フライパン、電子レンジ など" />

              <View style={styles.buttons}>
                {typeof editingKitchenId === "number" ? (
                  <Button label="削除" variant="destructive" onPress={deleteEditingKitchen} style={styles.deleteButton} />
                ) : null}
                <Button label="やめる" variant="subtle" onPress={() => setEditingKitchenId(null)} />
                <Button label="保存" onPress={kitchenForm.submitWith(saveEditingKitchen)} isLoading={kitchenForm.isSubmitting} />
              </View>
            </View>
          </Card>
        </FormScope>
      ) : null}
    </KeyboardAwareScrollView>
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
  lead: textStyles.hint,
  cards: {
    gap: spacing.sm,
  },
  formTitle: textStyles.heading,
  label: {
    ...textStyles.metaStrong,
    marginTop: spacing.xs,
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  deleteButton: {
    marginRight: "auto",
  },
  kitchenFields: {
    gap: spacing.sm,
  },
});
