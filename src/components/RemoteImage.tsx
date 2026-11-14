import { useState, type ReactNode } from "react";
import { Image, StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";

type Props = {
  uri: string | null | undefined;
  style?: StyleProp<ImageStyle>;
  // "box" draws an empty frame in the image's place; any other node replaces it as is.
  fallback?: ReactNode | "box";
};

// Shows the fallback both when there is no URL and when the image fails to load.
export function RemoteImage({ uri, style, fallback = null }: Props) {
  const [failedUri, setFailedUri] = useState<string | null>(null);

  if (uri && uri !== failedUri) {
    return <Image style={style} source={{ uri }} onError={() => setFailedUri(uri)} />;
  }
  if (fallback === "box") {
    return (
      <View style={[style as StyleProp<ViewStyle>, styles.box]}>
        <MaterialIcons name="restaurant" size={20} color={colors.outlineVariant} />
      </View>
    );
  }
  return <>{fallback}</>;
}

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceContainerHigh,
  },
});
