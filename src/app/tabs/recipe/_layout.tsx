import { Stack } from "expo-router/stack";
import { headerOptions } from "../../../theme";

export default function RecipeLayout() {
  return <Stack screenOptions={headerOptions} />;
}
