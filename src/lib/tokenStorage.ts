import * as SecureStore from "expo-secure-store";
import { COOKIE_SESSION_TOKEN, usesCookieSession } from "./api";

const TOKEN_KEY = "cookhub_token";

function removeLegacyWebToken() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

export async function getToken(): Promise<string | null> {
  if (usesCookieSession) {
    removeLegacyWebToken();
    return COOKIE_SESSION_TOKEN;
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function setToken(token: string): Promise<void> {
  if (usesCookieSession) return;
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function deleteToken(): Promise<void> {
  if (usesCookieSession) {
    removeLegacyWebToken();
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}
