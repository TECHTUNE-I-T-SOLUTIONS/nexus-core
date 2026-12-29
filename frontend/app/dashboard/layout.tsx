import { redirect } from "next/navigation"
import { getAuthUser } from "@/app/actions/auth"
import Dashboard from "@/components/dashboard"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getAuthUser()
  if (!user) redirect("/login?next=/dashboard")
  return <Dashboard user={user}>{children}</Dashboard>
}
