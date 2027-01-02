import { Tabs } from "expo-router";
import { StyleSheet, type ColorValue } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, headerOptions } from "@/theme";
import type { IconName } from "@/components/ui/icons";
import { NewNotificationCountProvider } from "@/context/NewNotificationCountContext";
import { AuthGate } from "@/components/user/AuthGate";
import { AccountButtons } from "@/components/user/AccountButtons";

function createTabIcon(iconName: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <MaterialIcons name={iconName} size={size} color={color as string} />;
  };
}

// With the same id, the pages opened from another tab before would stay below the one that opens now, and "←" would lead to them.
let openingCount = 0;
const newIdForEachOpening = () => String(openingCount++);

export default function TabsLayout() {
  return (
    <AuthGate>
      <NewNotificationCountProvider>
        <Tabs
          backBehavior="history"
          screenOptions={{
            ...headerOptions,
            tabBarActiveTintColor: colors.roastedBean,
            tabBarInactiveTintColor: colors.outlineVariant,
            tabBarShowLabel: false,
            tabBarStyle: styles.bar,
            headerRight: () => <AccountButtons />,
          }}
        >
          <Tabs.Screen name="index" options={{ title: "ホーム", tabBarAccessibilityLabel: "ホーム", tabBarIcon: createTabIcon("home") }} />
          <Tabs.Screen name="search" options={{ title: "検索", tabBarAccessibilityLabel: "検索", tabBarIcon: createTabIcon("search") }} />
          <Tabs.Screen name="post" options={{ title: "投稿", tabBarAccessibilityLabel: "投稿", headerShown: false, tabBarIcon: createTabIcon("add-circle-outline") }} />
          <Tabs.Screen name="(opened)" options={{ href: null, headerShown: false }} dangerouslySingular={newIdForEachOpening} />
        </Tabs>
      </NewNotificationCountProvider>
    </AuthGate>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.surfaceContainerHigh,
  },
});
