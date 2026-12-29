import { redirect } from "next/navigation"
import { getAuthUser } from "@/app/actions/auth"
import { ScheduleDetailPage } from "@/components/dashboard/schedule-detail-page"

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser()
  if (!user) redirect("/login")
  const { id } = await params
  return <ScheduleDetailPage scheduleId={id} />
}
