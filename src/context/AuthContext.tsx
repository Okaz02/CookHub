import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { fetchSession, login, logout, verifyRegistration, type AccountWithAccessToken } from "../lib/api-login";
import type { Account } from "../lib/api-schema";
import { toast } from "sonner-native";
import { ApiError, errorReason, setUnauthorizedHandler, usesCookieSession } from "../lib/api";
import { loadStoredAccessToken, saveAccessToken, deleteStoredAccessToken } from "../lib/access-token-storage";
import { openSessionChannel } from "../lib/session-channel";

type Session =
  | { status: "loading" | "signedOut"; account: null; accessToken: null }
  | { status: "signedIn"; account: Account; accessToken: string };

type AuthContextValue = Session & {
  signIn: (username: string, password: string) => Promise<void>;
  finishSignUp: (registrationId: string, verificationCode: string) => Promise<void>;
  signOut: () => Promise<void>;
  replaceAccount: (account: Account) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const SIGNED_OUT_SESSION: Session = { status: "signedOut", account: null, accessToken: null };
const LOADING_SESSION: Session = { status: "loading", account: null, accessToken: null };
const CONNECTION_FAILURE_TOAST_ID = "connection-failure";

// A 401 means the stored session is gone; any other failure leaves it for a retry.
async function restoreSession(): Promise<Session> {
  const accessToken = await loadStoredAccessToken();
  if (!accessToken) return SIGNED_OUT_SESSION;
  try {
    return { status: "signedIn", account: await fetchSession(accessToken), accessToken };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      await deleteStoredAccessToken();
      return SIGNED_OUT_SESSION;
    }
    throw error;
  }
}

async function endServerSession(accessToken: string) {
  try {
    await logout(accessToken);
  } catch (error) {
    const isSessionAlreadyGone = error instanceof ApiError && error.status === 401;
    if (isSessionAlreadyGone) return;
    if (usesCookieSession) throw error;
    console.warn("サーバー側のログアウトに失敗しました。", error);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>(LOADING_SESSION);
  const sessionChannelRef = useRef<ReturnType<typeof openSessionChannel>>(null);
  // Signing in here, or signing in or out in another tab, makes an answer that is still on its way outdated.
  const latestRestoreId = useRef(0);

  const clearSession = useCallback(async () => {
    await deleteStoredAccessToken();
    setSession(SIGNED_OUT_SESSION);
  }, []);

  useEffect(() => {
    function restoreAndApplySession() {
      const restoreId = ++latestRestoreId.current;
      toast.dismiss(CONNECTION_FAILURE_TOAST_ID);
      restoreSession()
        .then((restoredSession) => {
          if (restoreId === latestRestoreId.current) setSession(restoredSession);
        })
        .catch((error: unknown) => {
          if (restoreId !== latestRestoreId.current) return;
          toast.error("サーバーに接続できませんでした。", {
            id: CONNECTION_FAILURE_TOAST_ID,
            description: errorReason(error),
            duration: Infinity,
            dismissible: false,
            action: { label: "再試行", onClick: restoreAndApplySession },
          });
        });
    }
    restoreAndApplySession();

    const sessionChannel = openSessionChannel((sessionChange) => {
      latestRestoreId.current++;
      if (sessionChange === "signedOut") {
        setSession(SIGNED_OUT_SESSION);
      } else {
        // Nothing may be sent from screens of the previous account while the new one is being fetched.
        setSession(LOADING_SESSION);
        restoreAndApplySession();
      }
    });
    sessionChannelRef.current = sessionChannel;
    return () => {
      sessionChannelRef.current = null;
      sessionChannel?.close();
    };
  }, []);

  useEffect(() => {
    if (session.status !== "loading") toast.dismiss(CONNECTION_FAILURE_TOAST_ID);
  }, [session.status]);

  useLayoutEffect(() => {
    setUnauthorizedHandler(() => {
      if (session.status === "signedIn") clearSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [session.status, clearSession]);

  async function startSession({ account, accessToken }: AccountWithAccessToken) {
    latestRestoreId.current++;
    await saveAccessToken(accessToken);
    setSession({ status: "signedIn", account, accessToken });
    sessionChannelRef.current?.announce("signedIn");
  }

  async function signIn(username: string, password: string) {
    await startSession(await login(username, password));
  }

  async function finishSignUp(registrationId: string, verificationCode: string) {
    await startSession(await verifyRegistration(registrationId, verificationCode));
  }

  async function signOut() {
    if (session.accessToken) await endServerSession(session.accessToken);
    await clearSession();
    sessionChannelRef.current?.announce("signedOut");
  }

  function replaceAccount(account: Account) {
    setSession((previousSession) => (previousSession.status === "signedIn" ? { ...previousSession, account } : previousSession));
  }

  return <AuthContext.Provider value={{ ...session, signIn, finishSignUp, signOut, replaceAccount }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const authContextValue = useContext(AuthContext);
  if (!authContextValue) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return authContextValue;
}
