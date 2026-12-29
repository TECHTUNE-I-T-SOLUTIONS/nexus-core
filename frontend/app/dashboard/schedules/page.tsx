import { redirect } from "next/navigation"
import { getAuthUser } from "@/app/actions/auth"
import { SchedulesPage } from "@/components/dashboard/schedules"

export default async function Page() {
  const user = await getAuthUser()
  if (!user) redirect("/login?next=/dashboard/schedules")
  return <SchedulesPage />
}
