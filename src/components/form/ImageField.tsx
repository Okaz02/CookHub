import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import * as ImagePicker from "expo-image-picker";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import { uploadImage } from "../../lib/api-user";
import { IconLabel } from "../ui/IconLabel";
import { RemoteImage } from "../ui/RemoteImage";

type Props = {
  imageUrl: string | null;
  onChangeImageUrl: (url: string | null) => void;
  token: string;
  label: string;
  aspect?: [number, number];
  width?: number;
  style?: ViewStyle;
};

export function ImageField({ imageUrl, onChangeImageUrl, token, label, aspect = [4, 3], width = 120, style }: Props) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadErrorMessage, setUploadErrorMessage] = useState("");

  async function pickAndUploadImage() {
    const pickerResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect,
      quality: 0.8,
    });
    if (pickerResult.canceled || !pickerResult.assets?.[0]) return;

    setIsUploading(true);
    setUploadErrorMessage("");
    try {
      onChangeImageUrl(await uploadImage(pickerResult.assets[0].uri, token));
    } catch (uploadError) {
      setUploadErrorMessage(uploadError instanceof Error ? uploadError.message : "画像のアップロードに失敗しました。");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <View style={[{ width }, style]}>
      <Pressable style={[styles.frame, { aspectRatio: aspect[0] / aspect[1] }]} onPress={pickAndUploadImage} disabled={isUploading}>
        <RemoteImage uri={imageUrl} style={StyleSheet.absoluteFill} />
        {isUploading ? (
          <ActivityIndicator color={colors.roastedBean} />
        ) : imageUrl ? null : (
          <IconLabel icon="add-photo-alternate" label={label} iconSize={22} iconColor={colors.outline} isStacked />
        )}
      </Pressable>
      {imageUrl && !isUploading ? (
        <Pressable style={styles.remove} onPress={() => onChangeImageUrl(null)}>
          <MaterialIcons name="close" size={16} color={colors.linenCream} />
        </Pressable>
      ) : null}
      {uploadErrorMessage ? <Text style={styles.error}>{uploadErrorMessage}</Text> : null}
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
