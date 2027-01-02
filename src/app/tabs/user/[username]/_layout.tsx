import { PageStack } from "@/components/ui/PageStack";

// Opening a list straight from your own profile still leaves the user's page to go back to.
export const unstable_settings = { anchor: "index" };

export default function UserLayout() {
  return <PageStack />;
}
