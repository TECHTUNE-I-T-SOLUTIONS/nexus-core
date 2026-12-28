"use client"

import { useCallback, useEffect, useState } from "react"
import { KeyRound, Plus, ShieldOff } from "lucide-react"
import toast from "react-hot-toast"
import { Badge, Card, EmptyState, ErrorState, LoadingState } from "@/components/ui"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { PageHeader, Toolbar, formatDate, shortId } from "@/components/dashboard/shared"
import { ApiKeyModal } from "@/components/dashboard/api-key-modal"
import { useWorkspace } from "@/components/dashboard/workspace-context"
import { fetchApiKeys, revokeApiKey, type ApiKeyMetadata } from "@/lib/api-client"

export function ApiKeysPage() {
  const { tenantId, loading: workspaceLoading } = useWorkspace()
  const [keys, setKeys] = useState<ApiKeyMetadata[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [creating, setCreating] = useState(false)
  const [revoking, setRevoking] = useState<ApiKeyMetadata | null>(null)

  const load = useCallback(async () => {
    if (!tenantId) { setKeys([]); setLoading(false); return }
    setLoading(true); setError("")
    try { setKeys(await fetchApiKeys(tenantId)) }
    catch (err) { setError(err instanceof Error ? err.message : "Failed to load API keys") }
    finally { setLoading(false) }
  }, [tenantId])

  useEffect(() => { void load() }, [load])

  return (
    <div className="space-y-5">
      <PageHeader title="API keys" description="Scoped credentials for CI, scripts and server-to-server calls."
        actions={<Button onClick={() => setCreating(true)} disabled={!tenantId}><Plus className="size-4" /> Create key</Button>} />
      <Card className="overflow-hidden">
        <Toolbar>
          <span className="text-xs text-[var(--muted-foreground)]">{keys.filter(key => key.active).length} active · {keys.length} total</span>
          <Button variant="ghost" size="sm" onClick={load}>Refresh</Button>
        </Toolbar>
        {workspaceLoading || loading ? <LoadingState label="Loading API keys" rows={3} />
          : error ? <ErrorState message={error} onRetry={load} />
          : keys.length === 0 ? (
            <EmptyState title="No API keys" description="Create a key to authenticate machines against this workspace." icon={<KeyRound className="size-5" />}
              action={tenantId ? <Button onClick={() => setCreating(true)}><Plus className="size-4" /> Create key</Button> : undefined} />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {keys.map(key => (
                <li key={key.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm text-[var(--foreground)]">pk_{shortId(key.publicKeyId)}</span>
                      <Badge tone={key.active ? "success" : "neutral"}>{key.active ? "Active" : "Revoked"}</Badge>
                    </div>
                    <p className="mt-0.5 flex flex-wrap gap-1 text-[11px] text-[var(--muted-foreground)]">
                      {key.scopes.map(scope => <span key={scope} className="rounded bg-[var(--muted)] px-1.5 py-0.5 font-mono">{scope}</span>)}
                      <span className="ml-1">expires {formatDate(key.expiresAt)} · last used {formatDate(key.lastUsedAt)}</span>
                    </p>
                  </div>
                  {key.active && <Button variant="outline" size="sm" onClick={() => setRevoking(key)}><ShieldOff className="size-3.5" /> Revoke</Button>}
                </li>
              ))}
            </ul>
          )}
      </Card>
      <ApiKeyModal isOpen={creating} onClose={() => setCreating(false)} onSuccess={load} tenantId={tenantId} />
      <ConfirmDialog isOpen={Boolean(revoking)} onClose={() => setRevoking(null)} variant="danger" title="Revoke API key" confirmText="Revoke key"
        message="Anything using this key loses access immediately. This cannot be undone."
        onConfirm={async () => {
          if (!revoking) return
          try { await revokeApiKey(revoking.id, tenantId); toast.success("API key revoked"); await load() }
          catch (err) { toast.error(err instanceof Error ? err.message : "Failed to revoke key") }
        }} />
    </div>
  )
}
