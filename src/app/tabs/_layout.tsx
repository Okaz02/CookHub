import { Redirect, Tabs } from "expo-router";
import { StyleSheet, View, type ColorValue } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, headerOptions } from "../../theme";
import type { IconName } from "../../components/icons";
import { AuthGate } from "../../components/AuthGate";

export default function TabsLayout() {
  return <AuthGate signedIn={<SignedInTabs />} signedOut={<Redirect href="/welcome" />} />;
}

function tabIcon(name: IconName) {
  return function TabIcon({ focused, color }: { focused: boolean; color: ColorValue }) {
    return (
      <View style={[styles.icon, focused && styles.iconActive]}>
        <MaterialIcons name={name} size={22} color={color} />
      </View>
    );
  };
}

function SignedInTabs() {
  return (
    <Tabs
      screenOptions={{
        ...headerOptions,
        tabBarActiveTintColor: colors.roastedBean,
        tabBarInactiveTintColor: colors.outlineVariant,
        tabBarLabelStyle: styles.label,
        tabBarStyle: styles.bar,
      }}
    >
      <Tabs.Screen name="index" options={{ title: "ホーム", tabBarIcon: tabIcon("home") }} />
      <Tabs.Screen name="search" options={{ title: "検索", tabBarIcon: tabIcon("search") }} />
      <Tabs.Screen name="post" options={{ title: "投稿", headerShown: false, tabBarIcon: tabIcon("add-circle-outline") }} />
      <Tabs.Screen name="profile" options={{ title: "プロフィール", tabBarIcon: tabIcon("person") }} />
      <Tabs.Screen name="recipe" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="kitchens" options={{ href: null, title: "マイキッチン" }} />
      <Tabs.Screen name="user/[username]" options={{ href: null, title: "ユーザー" }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.surfaceContainerHigh,
  },
  icon: {
    alignItems: "center",
    justifyContent: "center",
    width: 56,
    height: 30,
    borderRadius: 15,
  },
  iconActive: {
    backgroundColor: colors.secondaryContainer,
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
  },
});
