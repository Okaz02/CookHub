import { useRouter } from "expo-router";
import { HeaderBackButton, type HeaderBackButtonProps } from "expo-router/react-navigation";
import { Stack } from "expo-router/stack";
import { AccountButton } from "@/components/user/AccountButton";
import { headerOptions } from "@/theme";

function BackToTab(buttonProps: HeaderBackButtonProps) {
  const router = useRouter();
  return <HeaderBackButton {...buttonProps} onPress={() => (router.canGoBack() ? router.back() : router.replace("/tabs"))} />;
}

export default function OpenedPagesLayout() {
  return (
    <Stack
      screenOptions={({ navigation, route }) => ({
        ...headerOptions,
        title: "",
        headerLeft: navigation.getState().routes[0]?.key === route.key ? BackToTab : undefined,
        headerRight: () => <AccountButton />,
      })}
    >
      <Stack.Screen name="profile" options={{ title: "プロフィール" }} />
      <Stack.Screen name="kitchens" options={{ title: "マイキッチン" }} />
    </Stack>
  );
}
