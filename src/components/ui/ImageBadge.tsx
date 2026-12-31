import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, hitSlopFor, iconSize, pressedStyles, radii } from "../../theme";
import type { IconName } from "./icons";

type Props = {
  icon: IconName;
  label?: string;
  onPress?: () => void;
  isBusy?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function ImageBadge({ icon, label, onPress, isBusy = false, style }: Props) {
  const content = isBusy ? (
    <ActivityIndicator size="small" color={colors.linenCream} />
  ) : (
    <MaterialIcons name={icon} size={iconSize.sm} color={colors.linenCream} />
  );
  if (!onPress) {
    return (
      <View style={[styles.badge, style]} accessibilityLabel={label}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      style={({ hovered, pressed }) => [styles.badge, (hovered || pressed) && pressedStyles.dim, style]}
      onPress={onPress}
      hitSlop={hitSlopFor(iconSize.md)}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: iconSize.md,
    height: iconSize.md,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.badgeOnImage,
  },
});
