import { redirect } from "next/navigation"
import { getAuthUser } from "@/app/actions/auth"
import { ApiKeysPage } from "@/components/dashboard/api-keys"

export default async function Page() {
  const user = await getAuthUser()
  if (!user) redirect("/login?next=/dashboard/api-keys")
  return <ApiKeysPage />
}
