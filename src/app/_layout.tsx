import { FontDisplay, useFonts } from "expo-font";
import { Stack } from "expo-router/stack";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { Toaster } from "sonner-native";
import { AuthProvider } from "../context/AuthContext";
import { fontFamily } from "../theme";

const toastTextStyle = { fontFamily, fontWeight: "400" } as const;

export default function RootLayout() {
  const [isFontLoaded, fontError] = useFonts({
    [fontFamily]: { uri: require("../../assets/fonts/LINESeedJP-Regular.ttf"), display: FontDisplay.SWAP },
  });
  if (!isFontLoaded && !fontError) return null;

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
        <Toaster richColors toastOptions={{ titleStyle: toastTextStyle, descriptionStyle: toastTextStyle, actionButtonTextStyle: toastTextStyle }} />
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
