import { redirect } from "next/navigation"
import Dashboard from "@/components/dashboard"
import { getAuthUser } from "@/app/actions/auth"

export default async function Page() {
  const user = await getAuthUser()
  if (!user) redirect("/login?next=/dashboard/dead-letters")
  return <Dashboard user={user} initialActive="Dead letters" />
}
