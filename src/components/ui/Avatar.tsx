import { StyleSheet } from "react-native";
import { iconSize, radii } from "@/theme";
import { PLACEHOLDER_IMAGE, RemoteImage } from "./RemoteImage";

type Props = {
  user: { avatar_url: string | null };
  size?: "sm" | "md" | "lg";
};

export function Avatar({ user, size = "sm" }: Props) {
  return <RemoteImage uri={user.avatar_url} style={styles[size]} placeholder={PLACEHOLDER_IMAGE.avatar} />;
}

const styles = StyleSheet.create({
  sm: {
    width: iconSize.md,
    height: iconSize.md,
    borderRadius: radii.pill,
  },
  md: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
  },
  lg: {
    width: 72,
    height: 72,
    borderRadius: radii.pill,
  },
});
