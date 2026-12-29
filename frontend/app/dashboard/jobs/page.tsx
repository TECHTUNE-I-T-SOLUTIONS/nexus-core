import { redirect } from "next/navigation"
import { getAuthUser } from "@/app/actions/auth"
import { JobsPage } from "@/components/dashboard/jobs"

export default async function Page() {
  const user = await getAuthUser()
  if (!user) redirect("/login?next=/dashboard/jobs")
  return <JobsPage />
}
