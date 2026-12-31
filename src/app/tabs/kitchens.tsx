import { useCallback, useState } from "react";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner-native";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { TextField } from "../../components/ui/TextField";
import { useAuth } from "../../context/AuthContext";
import { deleteKitchen, fetchMyKitchens, saveKitchen, type Kitchen, type KitchenInput } from "../../lib/api-user";
import { errorReason } from "../../lib/api";
import { confirmAction } from "../../lib/confirm";
import { kitchenSchema } from "../../lib/form-schemas";
import { addTool } from "../../lib/recipe-format";
import { useValidatedForm } from "../../hooks/useValidatedForm";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { TagInput } from "../../components/form/TagInput";
import { Button } from "../../components/ui/Button";
import { ServingsStepper } from "../../components/form/ServingsStepper";
import { colors, iconSize, spacing } from "../../theme";
import { Text } from "../../components/ui/Text";
import { Card } from "../../components/ui/Card";
import { Chip } from "../../components/ui/Chip";
import { ChipRow } from "../../components/ui/ChipRow";
import { CornerAvoidingView } from "../../components/ui/CornerAvoidingView";
import { Screen } from "../../components/ui/Screen";
import { SettingRow } from "../../components/ui/SettingRow";

const EMPTY_KITCHEN_INPUT: KitchenInput = { name: "", servings: 2, tools: [] };

export default function Kitchens() {
  const accessToken = useAuth().accessToken!;
  const fetchKitchenList = useCallback(() => fetchMyKitchens(accessToken), [accessToken]);
  const { data: loadedKitchens, isLoading, setData: setLoadedKitchens } = useFocusedRequest(fetchKitchenList, "マイキッチンを読み込めませんでした。");
  const kitchens = loadedKitchens ?? [];

  const [editingKitchenId, setEditingKitchenId] = useState<number | "new" | null>(null);
  const kitchenForm = useValidatedForm<KitchenInput>(kitchenSchema, EMPTY_KITCHEN_INPUT);
  const [typedToolName, setTypedToolName] = useState("");

  function startEdit(kitchen: Kitchen | null) {
    setTypedToolName("");
    if (kitchen) {
      const { id, ...kitchenFields } = kitchen;
      setEditingKitchenId(id);
      kitchenForm.reset(kitchenFields);
    } else {
      setEditingKitchenId("new");
      kitchenForm.reset({ ...EMPTY_KITCHEN_INPUT, name: kitchens.length === 0 ? "自宅" : "" });
    }
  }

  function closeEditorOf(finishedKitchenId: number | "new") {
    setEditingKitchenId((currentKitchenId) => (currentKitchenId === finishedKitchenId ? null : currentKitchenId));
  }

  const isNewKitchen = editingKitchenId === "new";
  const editorTitle = isNewKitchen ? "新しいキッチン" : "キッチンを編集";
  const deleteButton = !isNewKitchen && <Button label="削除" variant="destructive" onPress={deleteEditingKitchen} style={styles.deleteButton} />;

  async function saveEditingKitchen(kitchenInput: KitchenInput) {
    if (editingKitchenId === null) return;
    try {
      const id = editingKitchenId === "new" ? undefined : editingKitchenId;
      const savedKitchen = await saveKitchen({ ...kitchenInput, tools: addTool(kitchenInput.tools, typedToolName), id }, accessToken);
      setLoadedKitchens((previousKitchens) => {
        const currentKitchens = previousKitchens ?? [];
        if (isNewKitchen) return [...currentKitchens, savedKitchen];
        return currentKitchens.map((existingKitchen) => (existingKitchen.id === savedKitchen.id ? savedKitchen : existingKitchen));
      });
      closeEditorOf(editingKitchenId);
    } catch (error) {
      toast.error("キッチンを保存できませんでした。", { description: errorReason(error) });
    }
  }

  async function deleteEditingKitchen() {
    if (typeof editingKitchenId !== "number") return;
    if (!(await confirmAction("このキッチンを削除しますか？", kitchenForm.getValues("name"), "削除する"))) return;
    try {
      await deleteKitchen(editingKitchenId, accessToken);
      setLoadedKitchens((previousKitchens) => (previousKitchens ?? []).filter((existingKitchen) => existingKitchen.id !== editingKitchenId));
      closeEditorOf(editingKitchenId);
    } catch (error) {
      toast.error("キッチンを削除できませんでした。", { description: errorReason(error) });
    }
  }

  return (
    <Screen preset="form">
      <Text preset="meta">登録した環境を検索で選ぶと、その環境の器具と多く一致するレシピから順に出ます。</Text>

      {isLoading && <ActivityIndicator color={colors.roastedBean} />}
      <View style={styles.cards}>
        {kitchens.map((kitchen) => (
          <Card key={kitchen.id} onPress={() => startEdit(kitchen)} isSelected={editingKitchenId === kitchen.id}>
            <View style={styles.kitchen}>
              <View style={styles.kitchenHeader}>
                <MaterialIcons name="kitchen" size={iconSize.md} color={colors.mutedForest} />
                <Text preset="itemTitle" style={styles.kitchenName} numberOfLines={1}>
                  {kitchen.name}
                </Text>
                {kitchen.servings !== null && <Text preset="meta">{kitchen.servings}人分</Text>}
                <MaterialIcons name="chevron-right" size={iconSize.md} color={colors.outline} />
              </View>
              {kitchen.tools.length > 0 ? (
                <ChipRow>
                  {kitchen.tools.map((toolName) => (
                    <Chip key={toolName} label={toolName} />
                  ))}
                </ChipRow>
              ) : (
                <Text preset="meta">持っている器具を登録してください</Text>
              )}
            </View>
          </Card>
        ))}
        <Button label="マイキッチンを登録" icon="add" variant="dashed" onPress={() => startEdit(null)} />
      </View>

      {editingKitchenId !== null && (
        <FormProvider {...kitchenForm}>
          <Card style={styles.kitchenFields}>
            <CornerAvoidingView>
              <Text preset="heading">{editorTitle}</Text>
            </CornerAvoidingView>
            <SettingRow title="名前">
              <TextField name="name" placeholder="例: 自宅、実家、キャンプ" maxLength={50} />
            </SettingRow>
            <SettingRow title="ふだん作る人数">
              <ServingsStepper />
            </SettingRow>
            <SettingRow title="持っている器具">
              <TagInput typedText={typedToolName} onChangeTypedText={setTypedToolName} placeholder="IH、フライパン、電子レンジ など" />
            </SettingRow>
            <View style={styles.buttons}>
              {deleteButton}
              <Button label="やめる" variant="subtle" onPress={() => setEditingKitchenId(null)} />
              <Button label="保存" onPress={kitchenForm.submitWith(saveEditingKitchen)} isLoading={kitchenForm.isSubmitting} />
            </View>
          </Card>
        </FormProvider>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cards: {
    gap: spacing.sm,
  },
  kitchen: {
    gap: spacing.sm,
  },
  kitchenHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  kitchenName: {
    flex: 1,
    minWidth: 0,
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.sm,
  },
  deleteButton: {
    marginRight: "auto",
  },
  kitchenFields: {
    gap: spacing.md,
  },
});
