import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { login as apiLogin, logout as apiLogout, register as apiRegister, fetchSession, type Account } from "../lib/api-login";
import { ApiError, setUnauthorizedHandler } from "../lib/api";
import { loadStoredToken, saveToken, deleteStoredToken } from "../lib/token-storage";

export type AuthStatus = "loading" | "signedIn" | "signedOut" | "unreachable";

type AuthContextValue = {
  status: AuthStatus;
  account: Account | null;
  token: string | null;
  isLoading: boolean;
  retrySessionRestore: () => void;
  signIn: (username: string, password: string) => Promise<void>;
  signUp: (username: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  replaceAccount: (account: Account) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type RestoredSession =
  | { status: "signedIn"; account: Account; token: string }
  | { status: "signedOut" | "unreachable" };

// A 401 means the stored session is gone; any other failure leaves it for a retry.
async function restoreSession(): Promise<RestoredSession> {
  const token = await loadStoredToken();
  if (!token) return { status: "signedOut" };
  try {
    return { status: "signedIn", account: await fetchSession(token), token };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      await deleteStoredToken();
      return { status: "signedOut" };
    }
    return { status: "unreachable" };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [account, setAccount] = useState<Account | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const clearSession = useCallback(async () => {
    await deleteStoredToken();
    setAccount(null);
    setToken(null);
    setStatus("signedOut");
  }, []);

  const applyRestoredSession = useCallback((restoredSession: RestoredSession) => {
    setAccount(restoredSession.status === "signedIn" ? restoredSession.account : null);
    setToken(restoredSession.status === "signedIn" ? restoredSession.token : null);
    setStatus(restoredSession.status);
  }, []);

  useEffect(() => {
    restoreSession().then(applyRestoredSession);
  }, [applyRestoredSession]);

  function retrySessionRestore() {
    setStatus("loading");
    restoreSession().then(applyRestoredSession);
  }

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (status === "signedIn") clearSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [status, clearSession]);

  function startSession(signedInAccount: Account, newToken: string) {
    setAccount(signedInAccount);
    setToken(newToken);
    setStatus("signedIn");
  }

  async function signIn(username: string, password: string) {
    const { account: signedInAccount, token: newToken } = await apiLogin(username, password);
    await saveToken(newToken);
    startSession(signedInAccount, newToken);
  }

  async function signUp(username: string, email: string, password: string) {
    const { account: createdAccount, token: newToken } = await apiRegister(username, email, password);
    await saveToken(newToken);
    startSession(createdAccount, newToken);
  }

  async function signOut() {
    if (token) {
      await apiLogout(token).catch(() => undefined);
    }
    await clearSession();
  }

  return (
    <AuthContext.Provider
      value={{
        status,
        account,
        token,
        isLoading: status === "loading",
        retrySessionRestore: retrySessionRestore,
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
