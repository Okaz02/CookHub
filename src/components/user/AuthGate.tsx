import type { ReactNode } from "react";
import { useAuth } from "../../context/AuthContext";
import { LoadingScreen } from "../ui/LoadingScreen";

export function AuthGate({ signedIn, signedOut }: { signedIn: ReactNode; signedOut: ReactNode }) {
  const { status } = useAuth();
  if (status === "loading") return <LoadingScreen />;
  return <>{status === "signedIn" ? signedIn : signedOut}</>;
}
