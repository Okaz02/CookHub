import { Fragment, type ReactNode } from "react";
import { Redirect } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { LoadingScreen } from "../ui/LoadingScreen";

export function AuthGate({ children }: { children: ReactNode }) {
  const session = useAuth();
  if (session.status === "loading") return <LoadingScreen />;
  if (session.status === "signedOut") return <Redirect href="/welcome" />;
  // Another account starts with fresh screens instead of what the previous account had loaded.
  return <Fragment key={session.account.user_id}>{children}</Fragment>;
}
