import { Stack } from "expo-router/stack";
import { headerOptions } from "../../../theme";

export default function PostLayout() {
  return (
    <Stack screenOptions={headerOptions}>
      <Stack.Screen name="index" options={{ title: "投稿" }} />
    </Stack>
  );
}
