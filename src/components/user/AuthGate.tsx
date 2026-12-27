import type { ReactNode } from "react";
import { Redirect } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { LoadingScreen } from "../ui/LoadingScreen";

export function AuthGate({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  if (status === "loading") return <LoadingScreen />;
  if (status === "signedOut") return <Redirect href="/welcome" />;
  return children;
}
