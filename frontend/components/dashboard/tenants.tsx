"use client"

import { useState } from "react"
import { Building2, CirclePause, CirclePlay, Plus, Trash2 } from "lucide-react"
import toast from "react-hot-toast"
import { Badge, Card, EmptyState, ErrorState, LoadingState } from "@/components/ui"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { PageHeader, Toolbar, formatDate, shortId } from "@/components/dashboard/shared"
import { TenantModal } from "@/components/dashboard/tenant-modal"
import { useWorkspace } from "@/components/dashboard/workspace-context"
import { activateTenant, deleteTenant, suspendTenant, type Tenant } from "@/lib/api-client"

const tones: Record<string, "success" | "warning" | "danger" | "neutral"> = { ACTIVE: "success", SUSPENDED: "warning", DELETED: "danger" }

export function TenantsPage() {
  const { tenants, loading, error, reload, tenantId, setTenantId } = useWorkspace()
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<Tenant | null>(null)
  const [busyId, setBusyId] = useState("")

  const act = async (tenant: Tenant, action: "suspend" | "activate") => {
    setBusyId(tenant.id)
    try {
      await (action === "suspend" ? suspendTenant(tenant.id) : activateTenant(tenant.id))
      toast.success(action === "suspend" ? "Workspace suspended" : "Workspace activated")
      await reload()
    } catch (err) { toast.error(err instanceof Error ? err.message : "Action failed") }
    finally { setBusyId("") }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Workspaces" description="Tenants isolate jobs, schedules and webhooks. Switch the active workspace from the sidebar."
        actions={<Button onClick={() => setCreating(true)}><Plus className="size-4" /> New workspace</Button>} />
      <Card className="overflow-hidden">
        <Toolbar>
          <span className="text-xs text-[var(--muted-foreground)]">{tenants.length} workspace{tenants.length === 1 ? "" : "s"}</span>
          <Button variant="ghost" size="sm" onClick={reload}>Refresh</Button>
        </Toolbar>
        {loading ? <LoadingState label="Loading workspaces" rows={3} />
          : error ? <ErrorState message={error} onRetry={reload} />
          : tenants.length === 0 ? (
            <EmptyState title="No workspaces" description="Create your first workspace to get started." icon={<Building2 className="size-5" />}
              action={<Button onClick={() => setCreating(true)}><Plus className="size-4" /> New workspace</Button>} />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {tenants.map(tenant => (
                <li key={tenant.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[var(--foreground)]">{tenant.name}</span>
                      <Badge tone={tones[tenant.status] ?? "neutral"}>{tenant.status}</Badge>
                      {tenant.id === tenantId && <Badge tone="info">Active</Badge>}
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--muted-foreground)]">{shortId(tenant.id)} · {tenant.createdAt ? formatDate(tenant.createdAt) : "—"}</p>
                  </div>
                  {tenant.id !== tenantId && tenant.status === "ACTIVE" && <Button variant="ghost" size="sm" onClick={() => setTenantId(tenant.id)}>Switch to</Button>}
                  {tenant.status === "ACTIVE"
                    ? <Button variant="outline" size="sm" onClick={() => act(tenant, "suspend")} disabled={busyId === tenant.id}><CirclePause className="size-3.5" /> Suspend</Button>
                    : tenant.status === "SUSPENDED" ? <Button variant="outline" size="sm" onClick={() => act(tenant, "activate")} disabled={busyId === tenant.id}><CirclePlay className="size-3.5" /> Activate</Button> : null}
                  <Button variant="ghost" size="icon" aria-label="Delete workspace" onClick={() => setDeleting(tenant)} disabled={tenant.status === "DELETED"}><Trash2 className="size-4 text-[var(--danger)]" /></Button>
                </li>
              ))}
            </ul>
          )}
      </Card>
      <TenantModal isOpen={creating} onClose={() => setCreating(false)} onSuccess={reload} />
      <ConfirmDialog isOpen={Boolean(deleting)} onClose={() => setDeleting(null)} variant="danger" title="Delete workspace" confirmText="Delete workspace"
        message={`Delete "${deleting?.name}"? Its jobs, schedules and webhooks become inaccessible. This cannot be undone.`}
        onConfirm={async () => {
          if (!deleting) return
          try {
            await deleteTenant(deleting.id)
            if (deleting.id === tenantId) setTenantId("")
            toast.success("Workspace deleted")
            await reload()
          } catch (err) { toast.error(err instanceof Error ? err.message : "Failed to delete workspace") }
        }} />
    </div>
  )
}
