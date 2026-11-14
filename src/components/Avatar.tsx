import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";
import { RemoteImage } from "./RemoteImage";

type Props = {
  user: { username: string; avatar_url: string | null };
  size?: number;
};

export function Avatar({ user, size = 32 }: Props) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return (
    <RemoteImage
      uri={user.avatar_url}
      style={[styles.image, shape]}
      fallback={
        <View style={[styles.placeholder, shape]}>
          <Text style={[styles.initial, { fontSize: size * 0.45 }]}>{user.username.slice(0, 1).toUpperCase()}</Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: colors.surfaceContainerHigh,
  },
  placeholder: {
    backgroundColor: colors.dustyRose,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: {
    color: colors.linenCream,
    fontWeight: "700",
  },
});
