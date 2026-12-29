import { redirect } from "next/navigation"
import { getAuthUser } from "@/app/actions/auth"

export default async function ProfilePage() {
  const user = await getAuthUser()
  if (!user) redirect("/login?next=/dashboard/profile")
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--foreground)]">Profile</h2>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">Profile settings will be implemented soon.</p>
      </div>
    </div>
  )
}
