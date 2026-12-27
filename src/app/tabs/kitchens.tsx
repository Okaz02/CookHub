import { useCallback, useState } from "react";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner-native";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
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
import { colors, iconSize, textStyles, spacing } from "../../theme";
import { Card } from "../../components/ui/Card";
import { Chip } from "../../components/ui/Chip";
import { ChipRow } from "../../components/ui/ChipRow";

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

  async function saveEditingKitchen(kitchenInput: KitchenInput) {
    if (editingKitchenId === null) return;
    try {
      const savedKitchen = await saveKitchen({ ...kitchenInput, tools: addTool(kitchenInput.tools, typedToolName), ...(editingKitchenId === "new" ? {} : { id: editingKitchenId }) }, accessToken);
      setLoadedKitchens((previousKitchens) => {
        const currentKitchens = previousKitchens ?? [];
        return editingKitchenId === "new" ? [...currentKitchens, savedKitchen] : currentKitchens.map((existingKitchen) => (existingKitchen.id === savedKitchen.id ? savedKitchen : existingKitchen));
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
    <KeyboardAwareScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bottomOffset={spacing.xxxl}>
      <Text style={styles.lead}>登録した環境を検索で選ぶと、その環境で作れるレシピだけが出ます。</Text>

      {isLoading && <ActivityIndicator color={colors.roastedBean} />}
      <View style={styles.cards}>
        {kitchens.map((kitchen) => (
          <Card key={kitchen.id} onPress={() => startEdit(kitchen)} isSelected={editingKitchenId === kitchen.id}>
            <View style={styles.kitchen}>
              <View style={styles.kitchenHeader}>
                <MaterialIcons name="kitchen" size={iconSize.md} color={colors.mutedForest} />
                <Text style={styles.kitchenName} numberOfLines={1}>
                  {kitchen.name}
                </Text>
                {kitchen.servings !== null && <Text style={textStyles.meta}>{kitchen.servings}人分</Text>}
                <MaterialIcons name="chevron-right" size={iconSize.md} color={colors.outline} />
              </View>
              {kitchen.tools.length > 0 ? (
                <ChipRow>
                  {kitchen.tools.map((toolName) => (
                    <Chip key={toolName} label={toolName} />
                  ))}
                </ChipRow>
              ) : (
                <Text style={textStyles.meta}>持っている器具を登録してください</Text>
              )}
            </View>
          </Card>
        ))}
        <Button label="マイキッチンを登録" icon="add" variant="dashed" onPress={() => startEdit(null)} />
      </View>

      {editingKitchenId !== null && (
        <FormProvider {...kitchenForm}>
          <Card style={styles.kitchenFields}>
            <Text style={styles.formTitle}>{editingKitchenId === "new" ? "新しいキッチン" : "キッチンを編集"}</Text>

            <Text style={styles.label}>名前</Text>
            <TextField name="name" placeholder="例: 自宅、実家、キャンプ" maxLength={50} />

            <Text style={styles.label}>ふだん作る人数</Text>
            <ServingsStepper />

            <Text style={styles.label}>持っている器具</Text>
            <TagInput typedText={typedToolName} onChangeTypedText={setTypedToolName} placeholder="IH、フライパン、電子レンジ など" />

            <View style={styles.buttons}>
              {editingKitchenId !== "new" && <Button label="削除" variant="destructive" onPress={deleteEditingKitchen} style={styles.deleteButton} />}
              <Button label="やめる" variant="subtle" onPress={() => setEditingKitchenId(null)} />
              <Button label="保存" onPress={kitchenForm.submitWith(saveEditingKitchen)} isLoading={kitchenForm.isSubmitting} />
            </View>
          </Card>
        </FormProvider>
      )}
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
  kitchen: {
    gap: spacing.sm,
  },
  kitchenHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  kitchenName: {
    ...textStyles.itemTitle,
    flex: 1,
    minWidth: 0,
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
