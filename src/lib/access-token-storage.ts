import * as SecureStore from "expo-secure-store";
import { ACCESS_TOKEN_IN_COOKIE, usesCookieSession } from "./api";

const SECURE_STORE_ACCESS_TOKEN_KEY = "cookhub_token";

function removeLegacyWebAccessToken() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(SECURE_STORE_ACCESS_TOKEN_KEY);
  }
}

export async function loadStoredAccessToken(): Promise<string | null> {
  if (usesCookieSession) {
    removeLegacyWebAccessToken();
    return ACCESS_TOKEN_IN_COOKIE;
  }
  return SecureStore.getItemAsync(SECURE_STORE_ACCESS_TOKEN_KEY);
}

export async function saveAccessToken(accessToken: string): Promise<void> {
  if (usesCookieSession) return;
  await SecureStore.setItemAsync(SECURE_STORE_ACCESS_TOKEN_KEY, accessToken);
}

export async function deleteStoredAccessToken(): Promise<void> {
  if (usesCookieSession) {
    removeLegacyWebAccessToken();
    return;
  }
  await SecureStore.deleteItemAsync(SECURE_STORE_ACCESS_TOKEN_KEY);
}
