import { Redirect, Tabs } from "expo-router";
import { StyleSheet, type ColorValue } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, headerOptions } from "../../theme";
import type { IconName } from "../../components/ui/icons";
import { AuthGate } from "../../components/user/AuthGate";
import { AccountButton } from "../../components/user/AccountButton";

export default function TabsLayout() {
  return <AuthGate signedIn={<SignedInTabs />} signedOut={<Redirect href="/welcome" />} />;
}

function createTabIcon(iconName: IconName) {
  return function TabIcon({ color }: { color: ColorValue }) {
    return <MaterialIcons name={iconName} size={24} color={color} />;
  };
}

function SignedInTabs() {
  return (
    <Tabs
      screenOptions={{
        ...headerOptions,
        tabBarActiveTintColor: colors.roastedBean,
        tabBarInactiveTintColor: colors.outline,
        tabBarActiveBackgroundColor: colors.secondaryContainer,
        tabBarItemStyle: styles.item,
        tabBarLabelStyle: styles.label,
        tabBarStyle: styles.bar,
        headerRight: () => <AccountButton />,
      }}
    >
      <Tabs.Screen name="index" options={{ title: "ホーム", tabBarIcon: createTabIcon("home") }} />
      <Tabs.Screen name="search" options={{ title: "検索", tabBarIcon: createTabIcon("search") }} />
      <Tabs.Screen name="post" options={{ title: "投稿", headerShown: false, tabBarIcon: createTabIcon("add-circle-outline") }} />
      {/* Opened from the icon at the top right, not from the tab bar. */}
      <Tabs.Screen name="profile" options={{ href: null, title: "プロフィール" }} />
      <Tabs.Screen name="recipe" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="kitchens" options={{ href: null, title: "マイキッチン" }} />
      <Tabs.Screen name="user/[username]" options={{ href: null, headerShown: false }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.surfaceContainerHigh,
  },
  item: {
    marginHorizontal: 4,
    marginVertical: 4,
    borderRadius: 999,
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
  },
});
