import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner-native";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { FormTextField } from "../../components/form/FormTextField";
import { Stack } from "expo-router/stack";
import { useAuth } from "../../context/AuthContext";
import { deleteKitchen, fetchMyKitchens, saveKitchen, type Kitchen, type KitchenInput } from "../../lib/api-user";
import { ApiError } from "../../lib/api";
import { confirmAction } from "../../lib/confirm";
import { kitchenSchema } from "../../lib/form-schemas";
import { checkFormWith, notifyFirstFormError } from "../../lib/form-validation";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { KitchenCard } from "../../components/user/KitchenCard";
import { TagInput } from "../../components/form/TagInput";
import { Button } from "../../components/ui/Button";
import { ServingsStepper } from "../../components/form/ServingsStepper";
import { colors } from "../../theme";

const EMPTY_KITCHEN_INPUT: KitchenInput = { name: "", servings: 2, tools: [] };

export default function Kitchens() {
  const { token } = useAuth();
  const fetchKitchenList = useMemo(() => (token ? () => fetchMyKitchens(token).then((apiResponse) => apiResponse.data) : null), [token]);
  const { data: loadedKitchens, isLoading, setData: setLoadedKitchens } = useFocusedRequest(fetchKitchenList);
  const kitchens = loadedKitchens ?? [];

  const [editingKitchenId, setEditingKitchenId] = useState<number | "new" | null>(null);
  const { control, handleSubmit, reset, getValues, formState } = useForm<KitchenInput>({
    resolver: checkFormWith(kitchenSchema),
    defaultValues: EMPTY_KITCHEN_INPUT,
  });

  function startEdit(kitchen: Kitchen | null) {
    if (kitchen) {
      const { id, ...kitchenFields } = kitchen;
      setEditingKitchenId(id);
      reset(kitchenFields);
    } else {
      setEditingKitchenId("new");
      reset({ ...EMPTY_KITCHEN_INPUT, name: kitchens.length === 0 ? "自宅" : "" });
    }
  }

  async function saveEditingKitchen(kitchenInput: KitchenInput) {
    if (!token || editingKitchenId === null) return;
    try {
      const saveResponse = await saveKitchen({ ...kitchenInput, ...(editingKitchenId === "new" ? {} : { id: editingKitchenId }) }, token);
      setLoadedKitchens((previousKitchens) => {
        const currentKitchens = previousKitchens ?? [];
        return editingKitchenId === "new" ? [...currentKitchens, saveResponse.data] : currentKitchens.map((existingKitchen) => (existingKitchen.id === saveResponse.data.id ? saveResponse.data : existingKitchen));
      });
      setEditingKitchenId(null);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "保存に失敗しました。");
    }
  }

  async function deleteEditingKitchen() {
    if (!token || typeof editingKitchenId !== "number") return;
    if (!(await confirmAction("このキッチンを削除しますか？", getValues("name"), "削除する"))) return;
    try {
      await deleteKitchen(editingKitchenId, token);
      setLoadedKitchens((previousKitchens) => (previousKitchens ?? []).filter((existingKitchen) => existingKitchen.id !== editingKitchenId));
      setEditingKitchenId(null);
    } catch {
      toast.error("削除に失敗しました。");
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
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
        <View style={styles.form}>
          <Text style={styles.formTitle}>{editingKitchenId === "new" ? "新しいキッチン" : "キッチンを編集"}</Text>

          <Text style={styles.label}>名前</Text>
          <FormTextField control={control} name="name" placeholder="例: 自宅、実家、キャンプ" maxLength={50} />

          <Text style={styles.label}>ふだん作る人数</Text>
          <Controller
            control={control}
            name="servings"
            render={({ field: { value: servings, onChange: changeServings } }) => <ServingsStepper servings={servings} onChangeServings={changeServings} />}
          />

          <Text style={styles.label}>持っている器具</Text>
          <Controller
            control={control}
            name="tools"
            render={({ field: { value: tools, onChange: changeTools } }) => (
              <TagInput selectedTags={tools} onChangeTags={changeTools} placeholder="IH、フライパン、電子レンジ など" />
            )}
          />

          <View style={styles.buttons}>
            {typeof editingKitchenId === "number" ? (
              <Button label="削除" variant="danger" onPress={deleteEditingKitchen} style={styles.deleteButton} />
            ) : null}
            <Button label="やめる" variant="subtle" onPress={() => setEditingKitchenId(null)} />
            <Button label="保存" onPress={handleSubmit(saveEditingKitchen, notifyFirstFormError)} isLoading={formState.isSubmitting} />
          </View>
        </View>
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
    gap: 16,
    padding: 20,
  },
  lead: {
    fontSize: 13,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
  },
  cards: {
    gap: 10,
  },
  form: {
    gap: 10,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surfaceContainerLow,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  label: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 6,
  },
  deleteButton: {
    marginRight: "auto",
  },
});
