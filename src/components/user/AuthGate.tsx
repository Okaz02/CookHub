import type { ReactNode } from "react";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../ui/Button";
import { LoadingOrErrorScreen } from "../ui/LoadingOrErrorScreen";

export function AuthGate({ signedIn, signedOut }: { signedIn: ReactNode; signedOut: ReactNode }) {
  const { status, retrySessionRestore } = useAuth();
  if (status === "loading") return <LoadingOrErrorScreen />;
  if (status === "unreachable") {
    return <LoadingOrErrorScreen errorMessage="サーバーに接続できませんでした。" errorAction={<Button label="再試行" onPress={retrySessionRestore} />} />;
  }
  return <>{status === "signedIn" ? signedIn : signedOut}</>;
}
