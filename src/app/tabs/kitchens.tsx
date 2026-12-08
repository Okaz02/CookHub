import { useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { TextField } from "../../components/ui/TextField";
import { Stack } from "expo-router/stack";
import { useAuth } from "../../context/AuthContext";
import { deleteKitchen, fetchMyKitchens, saveKitchen, type Kitchen, type KitchenInput } from "../../lib/api-user";
import { ApiError } from "../../lib/api";
import { confirmAction } from "../../lib/confirm";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { AddKitchenCard, KitchenCard } from "../../components/user/KitchenCard";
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
  const [kitchenDraft, setKitchenDraft] = useState<KitchenInput>(EMPTY_KITCHEN_INPUT);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setMessage] = useState("");

  function startEdit(kitchen: Kitchen | null) {
    setMessage("");
    if (kitchen) {
      const { id, ...kitchenFields } = kitchen;
      setEditingKitchenId(id);
      setKitchenDraft(kitchenFields);
    } else {
      setEditingKitchenId("new");
      setKitchenDraft({ ...EMPTY_KITCHEN_INPUT, name: kitchens.length === 0 ? "自宅" : "" });
    }
  }

  async function saveEditingKitchen() {
    if (!token || editingKitchenId === null) return;
    if (!kitchenDraft.name.trim()) {
      setMessage("名前を入れてください。");
      return;
    }
    setIsSaving(true);
    setMessage("");
    try {
      const saveResponse = await saveKitchen({ ...kitchenDraft, ...(editingKitchenId === "new" ? {} : { id: editingKitchenId }) }, token);
      setLoadedKitchens((previousKitchens) => {
        const currentKitchens = previousKitchens ?? [];
        return editingKitchenId === "new" ? [...currentKitchens, saveResponse.data] : currentKitchens.map((existingKitchen) => (existingKitchen.id === saveResponse.data.id ? saveResponse.data : existingKitchen));
      });
      setEditingKitchenId(null);
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "保存に失敗しました。");
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteEditingKitchen() {
    if (!token || typeof editingKitchenId !== "number") return;
    if (!(await confirmAction("このキッチンを削除しますか？", kitchenDraft.name, "削除する"))) return;
    try {
      await deleteKitchen(editingKitchenId, token);
      setLoadedKitchens((previousKitchens) => (previousKitchens ?? []).filter((existingKitchen) => existingKitchen.id !== editingKitchenId));
      setEditingKitchenId(null);
    } catch {
      setMessage("削除に失敗しました。");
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
        <AddKitchenCard onPress={() => startEdit(null)} />
      </View>

      {editingKitchenId !== null ? (
        <View style={styles.form}>
          <Text style={styles.formTitle}>{editingKitchenId === "new" ? "新しいキッチン" : "キッチンを編集"}</Text>

          <Text style={styles.label}>名前</Text>
          <TextField
            value={kitchenDraft.name}
            onChangeText={(name) => setKitchenDraft((previousDraft) => ({ ...previousDraft, name }))}
            placeholder="例: 自宅、実家、キャンプ"
            maxLength={50}
          />

          <Text style={styles.label}>ふだん作る人数</Text>
          <ServingsStepper servings={kitchenDraft.servings} onChangeServings={(servings) => setKitchenDraft((previousDraft) => ({ ...previousDraft, servings }))} />

          <Text style={styles.label}>持っている器具</Text>
          <TagInput
            selectedTags={kitchenDraft.tools}
            onChangeTags={(tools) => setKitchenDraft((previousDraft) => ({ ...previousDraft, tools }))}
            placeholder="IH、フライパン、電子レンジ など"
          />

          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

          <View style={styles.buttons}>
            {typeof editingKitchenId === "number" ? (
              <Button label="削除" variant="danger" onPress={deleteEditingKitchen} style={styles.deleteButton} />
            ) : null}
            <Button label="やめる" variant="subtle" onPress={() => setEditingKitchenId(null)} />
            <Button label="保存" onPress={saveEditingKitchen} isLoading={isSaving} />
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
  error: {
    fontSize: 12,
    color: colors.error,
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
