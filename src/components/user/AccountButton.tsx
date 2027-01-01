import { useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, View, type ViewInstance } from "react-native";
import { useRouter, type Href } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, controlHeight, hitSlopFor, iconSize, pressedStyles, shadows, radii, spacing } from "@/theme";
import { Text } from "@/components/ui/Text";
import { toast } from "sonner-native";
import { errorReason } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { IconName } from "@/components/ui/icons";
import { Avatar } from "@/components/ui/Avatar";
import { Byline } from "@/components/ui/Byline";

export function AccountButton() {
  const router = useRouter();
  const { account, signOut } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [menuTop, setMenuTop] = useState(0);
  const accountButtonRef = useRef<ViewInstance>(null);
  if (!account) return null;

  function openMenuUnderButton() {
    accountButtonRef.current?.measureInWindow((_buttonLeft, buttonTop, _buttonWidth, buttonHeight) => {
      setMenuTop(buttonTop + buttonHeight + spacing.xs);
      setIsMenuOpen(true);
    });
  }

  function navigateFromMenu(href: Href) {
    setIsMenuOpen(false);
    router.push(href);
  }

  async function signOutToWelcome() {
    setIsMenuOpen(false);
    try {
      await signOut();
      router.replace("/welcome");
    } catch (error) {
      toast.error("ログアウトできませんでした。", { description: errorReason(error) });
    }
  }

  return (
    <>
      <Pressable
        ref={accountButtonRef}
        style={({ hovered, pressed }) => [styles.button, (hovered || pressed) && pressedStyles.dim]}
        onPress={openMenuUnderButton}
        hitSlop={hitSlopFor(iconSize.md)}
        accessibilityRole="button"
        accessibilityLabel="アカウント"
      >
        <Avatar user={account} />
      </Pressable>
      <Modal visible={isMenuOpen} transparent animationType="fade" onRequestClose={() => setIsMenuOpen(false)}>
        <View style={styles.overlay}>
          {/* The backdrop lies behind the menu, so taps on the menu never reach it. */}
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setIsMenuOpen(false)} accessibilityRole="button" accessibilityLabel="閉じる" />
          <View style={[styles.menu, { marginTop: menuTop }]}>
            <Byline user={account} style={styles.who} />
            <MenuItem icon="person" label="プロフィール" onPress={() => navigateFromMenu("/tabs/profile")} />
            <MenuItem icon="kitchen" label="マイキッチン" onPress={() => navigateFromMenu("/tabs/kitchens")} />
            <View style={styles.divider} />
            <MenuItem icon="logout" label="ログアウト" onPress={signOutToWelcome} isDestructive />
          </View>
        </View>
      </Modal>
    </>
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
  overlay: {
    flex: 1,
    alignItems: "flex-end",
    paddingRight: spacing.sm,
    backgroundColor: colors.menuScrim,
  },
  menu: {
    minWidth: 220,
    paddingVertical: spacing.sm,
    borderRadius: radii.box,
    borderCurve: "continuous",
    backgroundColor: colors.surfaceContainerLowest,
    boxShadow: shadows.raised,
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
