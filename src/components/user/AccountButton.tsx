import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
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
        <Avatar user={account} size={30} />
      </Pressable>
      <Modal visible={isMenuOpen} transparent animationType="fade" onRequestClose={() => setIsMenuOpen(false)}>
        <View style={styles.overlay}>
          {/* The backdrop lies behind the menu, so taps on the menu never reach it. */}
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setIsMenuOpen(false)} accessibilityLabel="閉じる" />
          <View style={styles.menu}>
            <View style={styles.who}>
              <Avatar user={account} size={36} />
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
      <MaterialIcons name={icon} size={20} color={isDanger ? colors.error : colors.mutedForest} />
      <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    marginHorizontal: 12,
  },
  overlay: {
    flex: 1,
    alignItems: "flex-end",
    paddingTop: 52,
    paddingRight: 8,
    backgroundColor: "rgba(0,0,0,0.08)",
  },
  menu: {
    minWidth: 220,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: colors.surfaceContainerLowest,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  who: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  name: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: "700",
    color: colors.onSurface,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 44,
    paddingHorizontal: 16,
  },
  label: {
    fontSize: 15,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 4,
    backgroundColor: colors.outlineVariant,
  },
});
