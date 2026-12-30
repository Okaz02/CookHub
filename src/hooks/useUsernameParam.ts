import { useRoute } from "expo-router";

type UserRoute = { key: string; name: string; params?: { username: string } };

// The router has already decoded the path once. useLocalSearchParams decodes it again,
// which turns the name "m%69ka" into "mika" and would open another user's page.
export function useUsernameParam(): string {
  return useRoute<UserRoute>().params?.username as string;
}
