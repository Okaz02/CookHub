import { Stack } from "expo-router/stack";
import { headerOptions } from "../../../../theme";
import { AccountButton } from "../../../../components/user/AccountButton";

// Opening a list straight from your own profile still leaves the user's page to go back to.
export const unstable_settings = { initialRouteName: "index" };

// A user's page and the lists it links to (followers, following, most liked) stack on each other.
export default function UserLayout() {
  return <Stack screenOptions={{ ...headerOptions, headerRight: () => <AccountButton /> }} />;
}
