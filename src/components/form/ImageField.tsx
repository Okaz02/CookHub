import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import * as ImagePicker from "expo-image-picker";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import { uploadImage } from "../../lib/api-user";
import { RemoteImage } from "../ui/RemoteImage";

type Props = {
  value: string | null;
  onChange: (url: string | null) => void;
  token: string;
  label: string;
  aspect?: [number, number];
  width?: number;
  style?: ViewStyle;
};

export function ImageField({ value, onChange, token, label, aspect = [4, 3], width = 120, style }: Props) {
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
    <View style={[{ width }, style]}>
      <Pressable style={[styles.frame, { aspectRatio: aspect[0] / aspect[1] }]} onPress={pick} disabled={isUploading}>
        <RemoteImage uri={value} style={StyleSheet.absoluteFill} />
        {isUploading ? (
          <ActivityIndicator color={colors.roastedBean} />
        ) : value ? null : (
          <View style={styles.placeholder}>
            <MaterialIcons name="add-photo-alternate" size={22} color={colors.outline} />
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
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  remove: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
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
