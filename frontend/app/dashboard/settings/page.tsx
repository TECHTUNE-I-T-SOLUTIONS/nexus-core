import { redirect } from "next/navigation"
import { getAuthUser } from "@/app/actions/auth"
import { SettingsPage } from "@/components/dashboard/settings"

export default async function Page() {
  const user = await getAuthUser()
  if (!user) redirect("/login?next=/dashboard/settings")
  return <SettingsPage user={user} />
}
