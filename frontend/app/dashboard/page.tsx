import { redirect } from "next/navigation"
import { getAuthUser } from "@/app/actions/auth"
import { OverviewPage } from "@/components/dashboard/overview"

export default async function DashboardPage() {
  const user = await getAuthUser()
  if (!user) redirect("/login?next=/dashboard")
  return <OverviewPage />
}
