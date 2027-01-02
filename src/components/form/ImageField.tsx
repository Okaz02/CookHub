import { useEffect, useRef, useState } from "react";
import { useController } from "react-hook-form";
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { toast } from "sonner-native";
import { colors, hitSlopFor, iconSize, pressedStyles, radii, spacing } from "@/theme";
import { useAuth } from "@/context/AuthContext";
import { errorReason } from "@/lib/api";
import { uploadImage } from "@/lib/api-user";
import { IconLabel } from "@/components/ui/IconLabel";
import { ImageBadge } from "@/components/ui/ImageBadge";
import { RemoteImage } from "@/components/ui/RemoteImage";

type Props = {
  name: string;
  label: string;
  style?: StyleProp<ViewStyle>;
  onUploadingChange: (isUploading: boolean) => void;
};

export function ImageField({ name, label, style, onUploadingChange }: Props) {
  const accessToken = useAuth().accessToken!;
  const {
    field: { value: imageUrl, onChange: onChangeImageUrl },
  } = useController<Record<string, string | null>>({ name });
  const [isUploading, setIsUploading] = useState(false);
  const changeShownImageUrlRef = useRef<typeof onChangeImageUrl | null>(null);

  useEffect(() => {
    changeShownImageUrlRef.current = onChangeImageUrl;
    return () => {
      changeShownImageUrlRef.current = null;
    };
  }, [onChangeImageUrl]);

  async function pickAndUploadImage() {
    const pickerResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (pickerResult.canceled || !pickerResult.assets[0]) return;

    setIsUploading(true);
    onUploadingChange(true);
    try {
      const uploadedImageUrl = await uploadImage(pickerResult.assets[0].uri, "photo", accessToken);
      const changeShownImageUrl = changeShownImageUrlRef.current;
      const isRowRemoved = changeShownImageUrl === null;
      if (!isRowRemoved) changeShownImageUrl(uploadedImageUrl);
    } catch (uploadError) {
      toast.error("画像をアップロードできませんでした。", { description: errorReason(uploadError) });
    } finally {
      setIsUploading(false);
      onUploadingChange(false);
    }
  }

  const hasImage = !!imageUrl;
  return (
    <View style={[styles.imageField, style]}>
      <Pressable
        style={({ hovered, pressed }) => [styles.imageFrame, (hovered || pressed) && pressedStyles.dim]}
        onPress={pickAndUploadImage}
        disabled={isUploading}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: isUploading, busy: isUploading }}
      >
        <RemoteImage uri={imageUrl} style={StyleSheet.absoluteFill} />
        {isUploading && <ActivityIndicator color={colors.roastedBean} />}
        {!isUploading && !hasImage && <IconLabel icon="add-photo-alternate" label={label} variant="quiet" layout="stacked" />}
      </Pressable>
      {!isUploading && hasImage && (
        <Pressable
          style={({ hovered, pressed }) => [styles.removeImage, (hovered || pressed) && pressedStyles.dim]}
          onPress={() => onChangeImageUrl(null)}
          hitSlop={hitSlopFor(iconSize.md)}
          accessibilityRole="button"
          accessibilityLabel="写真を外す"
        >
          <ImageBadge icon="close" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  imageField: {
    width: 120,
  },
  imageFrame: {
    width: "100%",
    aspectRatio: 4 / 3,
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
  removeImage: {
    position: "absolute",
    top: spacing.sm,
    right: spacing.sm,
  },
});
