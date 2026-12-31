import { Stack } from "expo-router/stack";
import { headerOptions } from "../../../../theme";
import { AccountButton } from "../../../../components/user/AccountButton";

// Opening a list straight from your own profile still leaves the user's page to go back to.
export const unstable_settings = { anchor: "index" };

export default function UserLayout() {
  return <Stack screenOptions={{ ...headerOptions, title: "", headerRight: () => <AccountButton /> }} />;
}
