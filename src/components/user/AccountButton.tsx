import { Pressable, StyleSheet, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, controlHeight, hitSlopFor, iconSize, pressedStyles, radii, spacing } from "@/theme";
import { Text } from "@/components/ui/Text";
import { toast } from "sonner-native";
import { errorReason } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { IconName } from "@/components/ui/icons";
import { Avatar } from "@/components/ui/Avatar";
import { Byline } from "@/components/ui/Byline";
import { PopoverButton } from "@/components/ui/PopoverButton";

const MENU_WIDTH = 240;

export function AccountButton() {
  const router = useRouter();
  const { account, signOut } = useAuth();
  if (!account) return null;

  async function signOutToWelcome() {
    try {
      await signOut();
      router.replace("/welcome");
    } catch (error) {
      toast.error("ログアウトできませんでした。", { description: errorReason(error) });
    }
  }

  return (
    <PopoverButton label="アカウント" button={<Avatar user={account} size="md" />} buttonStyle={styles.button} hitSlop={hitSlopFor(controlHeight.md)} width={MENU_WIDTH}>
      {(closeMenu) => {
        const openPage = (href: Href) => {
          closeMenu();
          router.navigate(href);
        };
        return (
          <View style={styles.menu}>
            <Byline user={account} style={styles.who} />
            <MenuItem icon="person" label="プロフィール" onPress={() => openPage("/tabs/profile")} />
            <MenuItem icon="kitchen" label="マイキッチン" onPress={() => openPage("/tabs/kitchens")} />
            <View style={styles.divider} />
            <MenuItem
              icon="logout"
              label="ログアウト"
              isDestructive
              onPress={() => {
                closeMenu();
                signOutToWelcome();
              }}
            />
          </View>
        );
      }}
    </PopoverButton>
  );
}

function MenuItem({ icon, label, onPress, isDestructive = false }: { icon: IconName; label: string; onPress: () => void; isDestructive?: boolean }) {
  const labelColor = isDestructive ? colors.error : colors.onSurface;
  return (
    <Pressable
      style={({ hovered, pressed }) => [styles.item, (hovered || pressed) && pressedStyles.highlight]}
      onPress={onPress}
      hitSlop={hitSlopFor(controlHeight.md)}
      accessibilityRole="button"
    >
      <MaterialIcons name={icon} size={iconSize.md} color={isDestructive ? colors.error : colors.mutedForest} />
      <Text preset="body" style={{ color: labelColor }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    marginHorizontal: spacing.md,
  },
  menu: {
    paddingVertical: spacing.sm,
  },
  who: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: controlHeight.md,
    marginHorizontal: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.pill,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.xs,
    backgroundColor: colors.outlineVariant,
  },
});
