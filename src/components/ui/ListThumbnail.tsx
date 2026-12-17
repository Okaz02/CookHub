import { StyleSheet } from "react-native";
import { radii } from "../../theme";
import { PLACEHOLDER_IMAGE, RemoteImage } from "./RemoteImage";

// The square picture at the start of a ListRow.
export function ListThumbnail({ uri }: { uri: string | null }) {
  return <RemoteImage uri={uri} style={styles.thumbnail} placeholder={PLACEHOLDER_IMAGE.recipe} />;
}

const styles = StyleSheet.create({
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: radii.inner,
    borderCurve: "continuous",
  },
});
