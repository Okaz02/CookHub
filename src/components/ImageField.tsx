import { useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import * as ImagePicker from "expo-image-picker";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import { uploadImage } from "../lib/api-user";

type Props = {
  value: string | null;
  onChange: (url: string | null) => void;
  token: string;
  label: string;
  aspect?: [number, number];
  style?: ViewStyle;
};

export function ImageField({ value, onChange, token, label, aspect = [4, 3], style }: Props) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  async function pick() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect,
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]) return;

    setIsUploading(true);
    setError("");
    try {
      onChange(await uploadImage(result.assets[0].uri, token));
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "画像のアップロードに失敗しました。");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <View style={style}>
      <Pressable style={[styles.frame, { aspectRatio: aspect[0] / aspect[1] }]} onPress={pick} disabled={isUploading}>
        {value ? <Image style={StyleSheet.absoluteFill} source={{ uri: value }} /> : null}
        {isUploading ? (
          <ActivityIndicator color={colors.roastedBean} />
        ) : value ? null : (
          <View style={styles.placeholder}>
            <MaterialIcons name="add-photo-alternate" size={28} color={colors.outline} />
            <Text style={styles.placeholderText}>{label}</Text>
          </View>
        )}
      </Pressable>
      {value && !isUploading ? (
        <Pressable style={styles.remove} onPress={() => onChange(null)}>
          <MaterialIcons name="close" size={16} color={colors.linenCream} />
        </Pressable>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: "100%",
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  placeholder: {
    alignItems: "center",
    gap: 4,
  },
  placeholderText: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  remove: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  error: {
    marginTop: 4,
    fontSize: 12,
    color: colors.error,
  },
});
