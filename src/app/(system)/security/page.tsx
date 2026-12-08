import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { SecurityCenterView } from "@/components/security/security-center-view";

export const dynamic = "force-dynamic";

export default async function SecurityPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <SecurityCenterView />;
}
