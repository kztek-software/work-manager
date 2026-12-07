import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AutomationHubView } from "@/components/automation/automation-hub-view";

export const dynamic = "force-dynamic";

export default async function AutomationsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <AutomationHubView />;
}
