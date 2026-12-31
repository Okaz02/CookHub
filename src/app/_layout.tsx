import { Stack } from "expo-router/stack";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { Toaster } from "sonner-native";
import { AuthProvider } from "../context/AuthContext";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <AuthProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="welcome" />
            <Stack.Screen name="tabs" />
            <Stack.Screen name="login" options={{ presentation: "modal" }} />
            <Stack.Screen name="sign-up" options={{ presentation: "modal" }} />
            <Stack.Screen name="reset-password" options={{ presentation: "modal" }} />
          </Stack>
        </AuthProvider>
        <Toaster richColors toastOptions={{ titleStyle: { fontWeight: "400" }, actionButtonTextStyle: { fontWeight: "400" } }} />
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
