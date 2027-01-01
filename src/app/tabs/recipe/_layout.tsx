import { Stack } from "expo-router/stack";
import { headerOptions } from "../../../theme";
import { AccountButton } from "../../../components/user/AccountButton";

export default function RecipeLayout() {
  return <Stack screenOptions={{ ...headerOptions, title: "", headerRight: () => <AccountButton /> }} />;
}
