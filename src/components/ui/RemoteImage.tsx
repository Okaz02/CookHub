import { useState } from "react";
import { Image, StyleSheet, type ImageSourcePropType, type ImageStyle, type StyleProp } from "react-native";
import { colors } from "../../theme";

export const PLACEHOLDER_IMAGE = {
  avatar: require("../../../assets/images/avatar-default.png") as ImageSourcePropType,
  recipe: require("../../../assets/images/recipe-placeholder.png") as ImageSourcePropType,
};

type Props = {
  uri: string | null | undefined;
  style?: StyleProp<ImageStyle>;
  placeholder?: ImageSourcePropType;
};

// Shows the placeholder both when there is no URL and when the image fails to load.
export function RemoteImage({ uri, style, placeholder }: Props) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const canShowRemoteImage = !!uri && uri !== failedUri;
  if (!canShowRemoteImage && !placeholder) return null;
  return (
    <Image
      style={[styles.image, style]}
      source={canShowRemoteImage ? { uri } : placeholder}
      resizeMode={canShowRemoteImage ? "cover" : "contain"}
      onError={() => setFailedUri(uri ?? null)}
    />
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: colors.surfaceContainerHigh,
  },
});
