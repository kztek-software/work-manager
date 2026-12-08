import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { PortfolioCommandCenter } from "@/components/portfolio/portfolio-command-center";

export const dynamic = "force-dynamic";

export default async function PortfolioPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <PortfolioCommandCenter />;
}
