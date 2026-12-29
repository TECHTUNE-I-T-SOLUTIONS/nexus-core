import { redirect } from "next/navigation"
import { getAuthUser } from "@/app/actions/auth"
import { DeadLettersPage } from "@/components/dashboard/dead-letters"

export default async function Page() {
  const user = await getAuthUser()
  if (!user) redirect("/login?next=/dashboard/dead-letters")
  return <DeadLettersPage />
}
