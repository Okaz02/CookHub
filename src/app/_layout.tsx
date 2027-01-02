import { FontDisplay, useFonts } from "expo-font";
import { Platform, type TextStyle } from "react-native";
import { Stack } from "expo-router/stack";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { Toaster } from "sonner-native";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { fontFamily, radii } from "@/theme";

// A toast takes only plain text, so here the browser itself has to find the phrases.
const toastTextStyle: TextStyle = { fontFamily, fontWeight: "400", ...Platform.select({ web: { wordBreak: "auto-phrase" } as TextStyle }) };

function RootStack() {
  const { account } = useAuth();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="tabs" />
      {/* Signing in leaves these for the tabs, so none stays below them as something to go back to. */}
      <Stack.Protected guard={!account} redirectTo="tabs">
        <Stack.Screen name="welcome" />
        <Stack.Screen name="login" options={{ presentation: "modal" }} />
        <Stack.Screen name="sign-up" options={{ presentation: "modal" }} />
        <Stack.Screen name="reset-password" options={{ presentation: "modal" }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [isFontLoaded, fontError] = useFonts({
    [fontFamily]: { uri: require("@/assets/fonts/LINESeedJP-Regular.ttf"), display: FontDisplay.SWAP },
  });
  if (!isFontLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <AuthProvider>
          <RootStack />
        </AuthProvider>
        <Toaster
          theme="light"
          richColors
          toastOptions={{ style: { borderRadius: radii.box }, titleStyle: toastTextStyle, descriptionStyle: toastTextStyle, actionButtonTextStyle: toastTextStyle }}
        />
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
