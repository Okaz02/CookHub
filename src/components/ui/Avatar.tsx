import { StyleSheet, type ImageStyle, type StyleProp } from "react-native";
import { iconSize, radii } from "../../theme";
import { PLACEHOLDER_IMAGE, RemoteImage } from "./RemoteImage";

type Props = {
  user: { username: string; avatar_url: string | null };
  size?: "md" | "lg";
  style?: StyleProp<ImageStyle>;
};

export function Avatar({ user, size = "md", style }: Props) {
  return <RemoteImage uri={user.avatar_url} style={[styles[size], style]} placeholder={PLACEHOLDER_IMAGE.avatar} />;
}

const styles = StyleSheet.create({
  md: {
    width: iconSize.md,
    height: iconSize.md,
    borderRadius: radii.pill,
  },
  lg: {
    width: 72,
    height: 72,
    borderRadius: radii.pill,
  },
});
