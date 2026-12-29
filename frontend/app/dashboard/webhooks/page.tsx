import { redirect } from "next/navigation"
import { getAuthUser } from "@/app/actions/auth"
import { WebhooksPage } from "@/components/dashboard/webhooks"

export default async function Page() {
  const user = await getAuthUser()
  if (!user) redirect("/login?next=/dashboard/webhooks")
  return <WebhooksPage />
}
