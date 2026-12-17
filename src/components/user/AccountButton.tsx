import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, textStyles, radii, spacing } from "../../theme";
import { useAuth } from "../../context/AuthContext";
import type { IconName } from "../ui/icons";
import { Avatar } from "../ui/Avatar";

// The signed-in user's icon at the top right of every screen; it opens the account menu.
export function AccountButton() {
  const router = useRouter();
  const { account, signOut } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  if (!account) return null;

  function navigateFromMenu(href: Href) {
    setIsMenuOpen(false);
    router.push(href);
  }

  async function signOutToWelcome() {
    setIsMenuOpen(false);
    await signOut();
    router.replace("/welcome");
  }

  return (
    <>
      <Pressable style={styles.button} onPress={() => setIsMenuOpen(true)} accessibilityRole="button" accessibilityLabel="アカウント">
        <Avatar user={account} size={24} />
      </Pressable>
      <Modal visible={isMenuOpen} transparent animationType="fade" onRequestClose={() => setIsMenuOpen(false)}>
        <View style={styles.overlay}>
          {/* The backdrop lies behind the menu, so taps on the menu never reach it. */}
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setIsMenuOpen(false)} accessibilityLabel="閉じる" />
          <View style={styles.menu}>
            <View style={styles.who}>
              <Avatar user={account} size={24} />
              <Text style={styles.name} numberOfLines={1}>
                {account.username}
              </Text>
            </View>
            <MenuItem icon="person" label="プロフィール" onPress={() => navigateFromMenu("/tabs/profile")} />
            <MenuItem icon="kitchen" label="マイキッチン" onPress={() => navigateFromMenu("/tabs/kitchens")} />
            <View style={styles.divider} />
            <MenuItem icon="logout" label="ログアウト" onPress={signOutToWelcome} isDanger />
          </View>
        </View>
      </Modal>
    </>
  );
}

function MenuItem({ icon, label, onPress, isDanger = false }: { icon: IconName; label: string; onPress: () => void; isDanger?: boolean }) {
  const labelColor = isDanger ? colors.error : colors.onSurface;
  return (
    <Pressable style={styles.item} onPress={onPress} accessibilityRole="button">
      <MaterialIcons name={icon} size={24} color={isDanger ? colors.error : colors.mutedForest} />
      <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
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
    paddingTop: 52,
    paddingRight: spacing.sm,
    backgroundColor: "rgba(0,0,0,0.08)",
  },
  menu: {
    minWidth: 220,
    paddingVertical: spacing.xs,
    borderRadius: radii.box,
    backgroundColor: colors.surfaceContainerLowest,
    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
  },
  who: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  name: {
    ...textStyles.bodyStrong,
    flexShrink: 1,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 40,
    paddingHorizontal: spacing.lg,
  },
  label: textStyles.body,
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.xs,
    backgroundColor: colors.outlineVariant,
  },
});
