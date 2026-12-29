import { redirect } from "next/navigation"
import { getAuthUser } from "@/app/actions/auth"
import { JobDetailPage } from "@/components/dashboard/job-detail-page"

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser()
  if (!user) redirect("/login")
  const { id } = await params
  return <JobDetailPage jobId={id} />
}
