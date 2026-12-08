import { Alert, Platform } from "react-native";

export function confirmAction(
  title: string,
  message: string,
  confirmButtonLabel: string,
  isDestructive = true
): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(typeof window !== "undefined" && window.confirm(`${title}\n${message}`));
  }

  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: "キャンセル", style: "cancel", onPress: () => resolve(false) },
        { text: confirmButtonLabel, style: isDestructive ? "destructive" : "default", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}
