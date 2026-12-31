import { useCallback, useState } from "react";
import { Image, StyleSheet, type ImageSourcePropType, type ImageStyle, type StyleProp } from "react-native";
import { useFocusEffect } from "expo-router";
import { isUploadedImage } from "../../lib/uploaded-image";
import { colors } from "../../theme";

export const PLACEHOLDER_IMAGE = {
  avatar: require("../../../assets/images/avatar-default.png") as ImageSourcePropType,
  recipe: require("../../../assets/images/recipe-placeholder.png") as ImageSourcePropType,
};

type Props = {
  uri: string | null;
  style?: StyleProp<ImageStyle>;
  placeholder?: ImageSourcePropType;
};

export function RemoteImage({ uri, style, placeholder }: Props) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  useFocusEffect(useCallback(() => setFailedUri(null), []));
  const canShowRemoteImage = !!uri && isUploadedImage(uri) && uri !== failedUri;
  if (!canShowRemoteImage && !placeholder) return null;
  return (
    <Image
      style={[styles.image, style]}
      source={canShowRemoteImage ? { uri } : placeholder}
      resizeMode={canShowRemoteImage ? "cover" : "contain"}
      onError={() => setFailedUri(uri)}
    />
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: colors.surfaceContainerHigh,
  },
});
