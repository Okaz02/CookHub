import { Redirect } from "expo-router";
import { AuthGate } from "../components/user/AuthGate";

export default function Index() {
  return (
    <AuthGate>
      <Redirect href="/tabs" />
    </AuthGate>
  );
}
