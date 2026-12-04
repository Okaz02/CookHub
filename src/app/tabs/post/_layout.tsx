import { Stack } from "expo-router/stack";
import { headerOptions } from "../../../theme";
import { AccountButton } from "../../../components/user/AccountButton";

// The editor always sits on top of the posts list, so its back arrow returns there even when it
// was opened from a recipe page.
export const unstable_settings = { initialRouteName: "index" };

export default function PostLayout() {
  return (
    <Stack screenOptions={headerOptions}>
      <Stack.Screen name="index" options={{ title: "投稿", headerRight: () => <AccountButton /> }} />
    </Stack>
  );
}
