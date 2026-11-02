import { redirect } from "next/navigation"
import Dashboard from "@/components/dashboard"
import { getAuthUser } from "@/app/actions/auth"

export default async function ApiKeysPage() {
  const user = await getAuthUser()
  if (!user) redirect("/login?next=/dashboard/api-keys")
  return <Dashboard user={user} initialActive="API Keys" />
}
