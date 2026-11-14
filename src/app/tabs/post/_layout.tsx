import { Stack } from "expo-router/stack";

export default function PostLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" options={{ headerShown: true, title: "投稿", headerTitleAlign: "left" }} />
    </Stack>
  );
}
