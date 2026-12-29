import { redirect } from "next/navigation"
import { getAuthUser } from "@/app/actions/auth"
import { TenantsPage } from "@/components/dashboard/tenants"

export default async function Page() {
  const user = await getAuthUser()
  if (!user) redirect("/login?next=/dashboard/tenants")
  return <TenantsPage />
}
