import { toast } from "sonner-native";
import { errorReason } from "../../lib/api";
import { useState } from "react";
import { useController } from "react-hook-form";
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import * as ImagePicker from "expo-image-picker";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, radii } from "../../theme";
import { uploadImage } from "../../lib/api-user";
import { IconLabel } from "../ui/IconLabel";
import { RemoteImage } from "../ui/RemoteImage";

type Props = {
  name: string;
  accessToken: string;
  label: string;
  aspect?: [number, number];
  width?: number;
  style?: ViewStyle;
};

export function ImageField({ name, accessToken, label, aspect = [4, 3], width = 120, style }: Props) {
  const {
    field: { value: imageUrl, onChange: onChangeImageUrl },
  } = useController<Record<string, string | null>>({ name });
  const [isUploading, setIsUploading] = useState(false);

  async function pickAndUploadImage() {
    const pickerResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect,
      quality: 0.8,
    });
    if (pickerResult.canceled || !pickerResult.assets?.[0]) return;

    setIsUploading(true);
    try {
      onChangeImageUrl(await uploadImage(pickerResult.assets[0].uri, accessToken));
    } catch (uploadError) {
      toast.error("画像をアップロードできませんでした。", { description: errorReason(uploadError) });
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <View style={[{ width }, style]}>
      <Pressable
        style={[styles.frame, { aspectRatio: aspect[0] / aspect[1] }]}
        onPress={pickAndUploadImage}
        disabled={isUploading}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: isUploading, busy: isUploading }}
      >
        <RemoteImage uri={imageUrl} style={StyleSheet.absoluteFill} />
        {isUploading ? (
          <ActivityIndicator color={colors.roastedBean} />
        ) : imageUrl ? null : (
          <IconLabel icon="add-photo-alternate" label={label} iconColor={colors.outline} isStacked />
        )}
      </Pressable>
      {imageUrl && !isUploading ? (
        <Pressable style={styles.remove} onPress={() => onChangeImageUrl(null)} accessibilityRole="button" accessibilityLabel="写真を外す">
          <MaterialIcons name="close" size={18} color={colors.linenCream} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: "100%",
    borderRadius: radii.inner,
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
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
});
