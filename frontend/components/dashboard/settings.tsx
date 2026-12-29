"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Copy, LogOut, UserRound, AlertTriangle } from "lucide-react"
import toast from "react-hot-toast"
import { Badge, Card } from "@/components/ui"
import { Button } from "@/components/ui/button"
import { PageHeader, formatDate } from "@/components/dashboard/shared"
import { useWorkspace } from "@/components/dashboard/workspace-context"
import { logoutUser } from "@/app/actions/auth"

export function SettingsPage({ user }: { user: { id?: string; fullName: string; email: string } }) {
  const { tenant, tenants, tenantId } = useWorkspace()
  const router = useRouter()
  const [signingOut, setSigningOut] = useState(false)
  const [showLogoutModal, setShowLogoutModal] = useState(false)

  const signOut = async () => {
    setSigningOut(true)
    try { await logoutUser(); router.push("/login") }
    finally { setSigningOut(false) }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" description="Your account and the workspace this dashboard is scoped to." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-full bg-[var(--primary)]/10 text-[var(--primary)]"><UserRound className="size-5" /></div>
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--foreground)]">Account</h2>
              <p className="text-xs text-[var(--muted-foreground)]">Signed in to NEXUS CORE</p>
            </div>
          </div>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-3">
              <dt className="text-[var(--muted-foreground)]">Name</dt><dd className="font-medium text-[var(--foreground)]">{user.fullName}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-3">
              <dt className="text-[var(--muted-foreground)]">Email</dt><dd className="truncate font-medium text-[var(--foreground)]">{user.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--muted-foreground)]">User ID</dt>
              <dd className="flex items-center gap-1.5 font-mono text-xs text-[var(--foreground)]">
                {user.id?.slice(0, 12) ?? "—"}…
                {user.id && <button aria-label="Copy user ID" onClick={() => { void navigator.clipboard.writeText(user.id!); toast.success("Copied") }}><Copy className="size-3.5 text-[var(--muted-foreground)]" /></button>}
              </dd>
            </div>
          </dl>
          <Button variant="outline" className="mt-5" onClick={() => setShowLogoutModal(true)} disabled={signingOut}><LogOut className="size-4" /> {signingOut ? "Signing out…" : "Sign out"}</Button>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--foreground)]">Active workspace</h2>
              <p className="text-xs text-[var(--muted-foreground)]">Every page is scoped to this tenant</p>
            </div>
            <Badge tone={tenant?.status === "ACTIVE" ? "success" : "warning"}>{tenant?.status ?? "None selected"}</Badge>
          </div>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-3">
              <dt className="text-[var(--muted-foreground)]">Workspace</dt><dd className="font-medium text-[var(--foreground)]">{tenant?.name ?? "No workspace selected"}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-3">
              <dt className="text-[var(--muted-foreground)]">Tenant ID</dt><dd className="font-mono text-xs text-[var(--foreground)]">{tenantId ? `${tenantId.slice(0, 12)}…` : "—"}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-3">
              <dt className="text-[var(--muted-foreground)]">Created</dt><dd className="text-[var(--foreground)]">{formatDate(tenant?.createdAt)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[var(--muted-foreground)]">Membership</dt><dd className="text-[var(--foreground)]">{tenants.length} workspace{tenants.length === 1 ? "" : "s"}</dd>
            </div>
          </dl>
          <p className="mt-5 rounded-lg border border-[var(--border)] bg-[var(--muted)] px-3 py-2 text-xs leading-5 text-[var(--muted-foreground)]">
            Runtime configuration (worker, scheduler and webhook flags, database and secrets) lives in the backend environment, not in this dashboard.
          </p>
        </Card>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <>
          <div className="fixed inset-0 z-50 bg-[#101828]/50 backdrop-blur-sm" onClick={() => setShowLogoutModal(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-xl">
              <div className="flex items-start gap-4">
                <div className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--warning)]/10 text-[var(--warning)]">
                  <AlertTriangle className="size-6" />
                </div>
                <div className="flex-1">
                  <h3 className="font-display text-lg font-semibold text-[var(--foreground)]">Sign out</h3>
                  <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                    Are you sure you want to sign out? You will need to sign in again to access your workspace.
                  </p>
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <Button variant="ghost" onClick={() => setShowLogoutModal(false)}>Cancel</Button>
                <Button variant="destructive" onClick={() => { setShowLogoutModal(false); signOut() }} disabled={signingOut}>
                  {signingOut ? "Signing out…" : "Sign out"}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
