import { Fragment, type ReactNode } from "react";
import { Redirect } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { LoadingScreen } from "@/components/ui/LoadingScreen";

export function AuthGate({ children }: { children: ReactNode }) {
  const { status, account } = useAuth();
  if (status === "loading") return <LoadingScreen />;
  if (!account) return <Redirect href="/welcome" />;
  // Another account starts with fresh screens instead of what the previous account had loaded.
  return <Fragment key={account.user_id}>{children}</Fragment>;
}
