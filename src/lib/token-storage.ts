import * as SecureStore from "expo-secure-store";
import { COOKIE_SESSION_TOKEN, usesCookieSession } from "./api";

const SECURE_STORE_TOKEN_KEY = "cookhub_token";

function removeLegacyWebToken() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(SECURE_STORE_TOKEN_KEY);
  }
}

export async function loadStoredToken(): Promise<string | null> {
  if (usesCookieSession) {
    removeLegacyWebToken();
    return COOKIE_SESSION_TOKEN;
  }
  return SecureStore.getItemAsync(SECURE_STORE_TOKEN_KEY);
}

export async function saveToken(token: string): Promise<void> {
  if (usesCookieSession) return;
  await SecureStore.setItemAsync(SECURE_STORE_TOKEN_KEY, token);
}

export async function deleteStoredToken(): Promise<void> {
  if (usesCookieSession) {
    removeLegacyWebToken();
    return;
  }
  await SecureStore.deleteItemAsync(SECURE_STORE_TOKEN_KEY);
}
