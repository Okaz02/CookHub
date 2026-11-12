import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useAuth } from "../../context/AuthContext";
import { clampServings, HEAT_PRESETS, TOOL_PRESETS } from "../../lib/api-recipe";
import { deleteKitchen, getKitchens, saveKitchen, type Kitchen, type KitchenInput } from "../../lib/api-user";
import { ApiError } from "../../lib/api";
import { confirmAction } from "../../lib/confirm";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { AddKitchenCard, KitchenCard } from "../../components/KitchenCard";
import { TagInput } from "../../components/TagInput";
import { colors } from "../../theme";

const MAX_KITCHENS = 5;
const EMPTY: KitchenInput = { name: "", servings: 2, heat_sources: [], tools: [] };

export default function Kitchens() {
  const { token } = useAuth();
  const fetchKitchens = useMemo(() => (token ? () => getKitchens(token).then((res) => res.data) : null), [token]);
  const { data, isLoading, setData } = useFocusedRequest(fetchKitchens);
  const kitchens = data ?? [];

  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [draft, setDraft] = useState<KitchenInput>(EMPTY);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");

  function startEdit(kitchen: Kitchen | null) {
    setMessage("");
    if (kitchen) {
      const { id, ...input } = kitchen;
      setEditingId(id);
      setDraft(input);
    } else {
      setEditingId("new");
      setDraft({ ...EMPTY, name: kitchens.length === 0 ? "自宅" : "" });
    }
  }

  async function save() {
    if (!token || editingId === null) return;
    if (!draft.name.trim()) {
      setMessage("名前を入れてください。");
      return;
    }
    setIsSaving(true);
    setMessage("");
    try {
      const res = await saveKitchen({ ...draft, ...(editingId === "new" ? {} : { id: editingId }) }, token);
      setData((prev) => {
        const list = prev ?? [];
        return editingId === "new" ? [...list, res.data] : list.map((item) => (item.id === res.data.id ? res.data : item));
      });
      setEditingId(null);
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "保存に失敗しました。");
    } finally {
      setIsSaving(false);
    }
  }

  async function remove() {
    if (!token || typeof editingId !== "number") return;
    if (!(await confirmAction("このキッチンを削除しますか？", draft.name, "削除する"))) return;
    try {
      await deleteKitchen(editingId, token);
      setData((prev) => (prev ?? []).filter((item) => item.id !== editingId));
      setEditingId(null);
    } catch {
      setMessage("削除に失敗しました。");
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: "マイキッチン" }} />
      <Text style={styles.lead}>
        自分の家の調理環境をカードにしておくと、検索でカードを押すだけで、その環境で作れるレシピが出ます。
      </Text>

      {isLoading && !data ? <ActivityIndicator color={colors.roastedBean} /> : null}
      <View style={styles.cards}>
        {kitchens.map((kitchen, index) => (
          <KitchenCard
            key={kitchen.id}
            kitchen={kitchen}
            index={index}
            selected={editingId === kitchen.id}
            onPress={() => startEdit(kitchen)}
            width={260}
          />
        ))}
        {kitchens.length < MAX_KITCHENS ? <AddKitchenCard onPress={() => startEdit(null)} width={260} /> : null}
      </View>

      {editingId !== null ? (
        <View style={styles.form}>
          <Text style={styles.formTitle}>{editingId === "new" ? "新しいキッチン" : "キッチンを編集"}</Text>

          <Text style={styles.label}>名前</Text>
          <TextInput
            style={styles.input}
            value={draft.name}
            onChangeText={(name) => setDraft((prev) => ({ ...prev, name }))}
            placeholder="例: 自宅、実家、キャンプ"
            maxLength={50}
          />

          <Text style={styles.label}>ふだん作る人数</Text>
          <View style={styles.stepper}>
            <Pressable
              style={styles.stepperButton}
              onPress={() => setDraft((prev) => ({ ...prev, servings: clampServings((prev.servings ?? 2) - 1) }))}
            >
              <MaterialIcons name="remove" size={16} color={colors.roastedBean} />
            </Pressable>
            <Text style={styles.stepperText}>{draft.servings ?? "-"}人分</Text>
            <Pressable
              style={styles.stepperButton}
              onPress={() => setDraft((prev) => ({ ...prev, servings: clampServings((prev.servings ?? 1) + 1) }))}
            >
              <MaterialIcons name="add" size={16} color={colors.roastedBean} />
            </Pressable>
          </View>

          <Text style={styles.label}>使える熱源</Text>
          <TagInput
            kind="heat"
            presets={HEAT_PRESETS}
            selected={draft.heat_sources}
            onChange={(heat_sources) => setDraft((prev) => ({ ...prev, heat_sources }))}
            placeholder="熱源を入力"
          />

          <Text style={styles.label}>持っている調理器具</Text>
          <TagInput
            kind="tool"
            presets={TOOL_PRESETS}
            selected={draft.tools}
            onChange={(tools) => setDraft((prev) => ({ ...prev, tools }))}
            placeholder="調理器具を入力"
          />

          {message ? <Text style={styles.error}>{message}</Text> : null}

          <View style={styles.buttons}>
            {typeof editingId === "number" ? (
              <Pressable style={styles.deleteButton} onPress={remove}>
                <Text style={styles.deleteText}>削除</Text>
              </Pressable>
            ) : null}
            <Pressable style={styles.cancelButton} onPress={() => setEditingId(null)}>
              <Text style={styles.cancelText}>やめる</Text>
            </Pressable>
            <Pressable style={styles.saveButton} onPress={save} disabled={isSaving}>
              {isSaving ? <ActivityIndicator size="small" color={colors.linenCream} /> : <Text style={styles.saveText}>保存</Text>}
            </Pressable>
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
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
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
  input: {
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    color: colors.onSurface,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  stepperButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperText: {
    fontSize: 14,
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
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  deleteText: {
    color: colors.error,
  },
  cancelButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  cancelText: {
    color: colors.onSurface,
  },
  saveButton: {
    minWidth: 80,
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.roastedBean,
  },
  saveText: {
    fontWeight: "700",
    color: colors.linenCream,
  },
});
