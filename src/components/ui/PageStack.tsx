import { useRouter } from "expo-router";
import { HeaderBackButton, type HeaderBackButtonProps } from "expo-router/react-navigation";
import { Stack } from "expo-router/stack";
import { AccountButton } from "@/components/user/AccountButton";
import { headerOptions } from "@/theme";

function BackToOpener(buttonProps: HeaderBackButtonProps) {
  const router = useRouter();
  return <HeaderBackButton {...buttonProps} onPress={() => (router.canGoBack() ? router.back() : router.replace("/tabs"))} />;
}

// Recipes and people open from any tab, so the first page of their stack leads back to that tab.
export function PageStack() {
  return (
    <Stack
      screenOptions={({ navigation, route }) => ({
        ...headerOptions,
        title: "",
        headerLeft: navigation.getState().routes[0]?.key === route.key ? BackToOpener : undefined,
        headerRight: () => <AccountButton />,
      })}
    />
  );
}
