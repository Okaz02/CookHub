import { toast } from "sonner-native";
import { errorReason } from "../../lib/api";
import { useState } from "react";
import { useController } from "react-hook-form";
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { colors, pressedStyles, radii, spacing } from "../../theme";
import { uploadImage } from "../../lib/api-user";
import { IconLabel } from "../ui/IconLabel";
import { ImageBadge } from "../ui/ImageBadge";
import { RemoteImage } from "../ui/RemoteImage";

type Props = {
  name: string;
  accessToken: string;
  label: string;
  aspect?: [number, number];
  style?: StyleProp<ViewStyle>;
};

export function ImageField({ name, accessToken, label, aspect = [4, 3], style }: Props) {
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
    <View style={[styles.field, style]}>
      <Pressable
        style={({ pressed }) => [styles.frame, { aspectRatio: aspect[0] / aspect[1] }, pressed && pressedStyles.dim]}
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
          <IconLabel icon="add-photo-alternate" label={label} variant="quiet" layout="stacked" />
        )}
      </Pressable>
      {imageUrl && !isUploading ? (
        <ImageBadge icon="close" label="写真を外す" onPress={() => onChangeImageUrl(null)} style={styles.remove} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    width: 120,
  },
  frame: {
    width: "100%",
    borderRadius: radii.inner,
    borderCurve: "continuous",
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
    top: spacing.xs,
    right: spacing.xs,
  },
});
