import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { login as apiLogin, logout as apiLogout, register as apiRegister, fetchSession, type Account } from "../lib/api-login";
import { toast } from "sonner-native";
import { ApiError, errorReason, setUnauthorizedHandler } from "../lib/api";
import { loadStoredAccessToken, saveAccessToken, deleteStoredAccessToken } from "../lib/access-token-storage";

export type AuthStatus = "loading" | "signedIn" | "signedOut";

type AuthContextValue = {
  status: AuthStatus;
  account: Account | null;
  accessToken: string | null;
  isLoading: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signUp: (username: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  replaceAccount: (account: Account) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type RestoredSession =
  | { status: "signedIn"; account: Account; accessToken: string }
  | { status: "signedOut" };

// A 401 means the stored session is gone; any other failure leaves it for a retry.
async function restoreSession(): Promise<RestoredSession> {
  const accessToken = await loadStoredAccessToken();
  if (!accessToken) return { status: "signedOut" };
  try {
    return { status: "signedIn", account: await fetchSession(accessToken), accessToken };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      await deleteStoredAccessToken();
      return { status: "signedOut" };
    }
    throw error;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [account, setAccount] = useState<Account | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const clearSession = useCallback(async () => {
    await deleteStoredAccessToken();
    setAccount(null);
    setAccessToken(null);
    setStatus("signedOut");
  }, []);

  const applyRestoredSession = useCallback((restoredSession: RestoredSession) => {
    setAccount(restoredSession.status === "signedIn" ? restoredSession.account : null);
    setAccessToken(restoredSession.status === "signedIn" ? restoredSession.accessToken : null);
    setStatus(restoredSession.status);
  }, []);

  useEffect(() => {
    function restoreAndApplySession() {
      restoreSession()
        .then(applyRestoredSession)
        .catch((error: unknown) =>
          toast.error("サーバーに接続できませんでした。", { description: errorReason(error), duration: Infinity, action: { label: "再試行", onClick: restoreAndApplySession } })
        );
    }
    restoreAndApplySession();
  }, [applyRestoredSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (status === "signedIn") clearSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [status, clearSession]);

  function startSession(signedInAccount: Account, issuedAccessToken: string) {
    setAccount(signedInAccount);
    setAccessToken(issuedAccessToken);
    setStatus("signedIn");
  }

  async function signIn(username: string, password: string) {
    const { account: signedInAccount, accessToken: issuedAccessToken } = await apiLogin(username, password);
    await saveAccessToken(issuedAccessToken);
    startSession(signedInAccount, issuedAccessToken);
  }

  async function signUp(username: string, email: string, password: string) {
    const { account: createdAccount, accessToken: issuedAccessToken } = await apiRegister(username, email, password);
    await saveAccessToken(issuedAccessToken);
    startSession(createdAccount, issuedAccessToken);
  }

  async function signOut() {
    if (accessToken) {
      await apiLogout(accessToken).catch(() => undefined);
    }
    await clearSession();
  }

  return (
    <AuthContext.Provider
      value={{
        status,
        account,
        accessToken,
        isLoading: status === "loading",
        signIn,
        signUp,
        signOut,
        replaceAccount: setAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const authContextValue = useContext(AuthContext);
  if (!authContextValue) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return authContextValue;
}
