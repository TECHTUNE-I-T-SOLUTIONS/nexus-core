"use client"

import { useCallback, useEffect, useState } from "react"
import { Pencil, Plus, RotateCw, Trash2, Webhook } from "lucide-react"
import toast from "react-hot-toast"
import { Card, EmptyState, ErrorState, LoadingState } from "@/components/ui"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/field"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { DeliveryStatusBadge, JsonBlock, PageHeader, Toolbar, formatDate, shortId } from "@/components/dashboard/shared"
import { WebhookModal } from "@/components/dashboard/webhook-modal"
import { useWorkspace } from "@/components/dashboard/workspace-context"
import { deleteWebhook, fetchWebhookDeliveries, fetchWebhooks, replayWebhookDelivery, type WebhookDelivery, type WebhookEndpoint } from "@/lib/api-client"

export function WebhooksPage() {
  const { tenantId, loading: workspaceLoading } = useWorkspace()
  const [tab, setTab] = useState<"endpoints" | "deliveries">("endpoints")
  const [webhooks, setWebhooks] = useState<WebhookEndpoint[]>([])
  const [deliveries, setDeliveries] = useState<WebhookDelivery[]>([])
  const [deliveryStatus, setDeliveryStatus] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<WebhookEndpoint | null>(null)
  const [deleting, setDeleting] = useState<WebhookEndpoint | null>(null)
  const [replaying, setReplaying] = useState("")
  const [expanded, setExpanded] = useState("")

  const load = useCallback(async () => {
    if (!tenantId) { setWebhooks([]); setDeliveries([]); setLoading(false); return }
    setLoading(true); setError("")
    try {
      const [endpoints, deliveryList] = await Promise.all([
        fetchWebhooks(tenantId),
        fetchWebhookDeliveries(tenantId, deliveryStatus || undefined),
      ])
      setWebhooks(endpoints); setDeliveries(deliveryList)
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to load webhooks") }
    finally { setLoading(false) }
  }, [tenantId, deliveryStatus])

  useEffect(() => { void load() }, [load])

  const replay = async (delivery: WebhookDelivery) => {
    setReplaying(delivery.id)
    try { await replayWebhookDelivery(delivery.id); toast.success("Delivery queued for replay"); await load() }
    catch (err) { toast.error(err instanceof Error ? err.message : "Replay failed") }
    finally { setReplaying("") }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Webhooks" description="Signed event delivery to your endpoints, with a replayable delivery log."
        actions={<Button onClick={() => { setEditing(null); setModalOpen(true) }} disabled={!tenantId}><Plus className="size-4" /> Create webhook</Button>} />

      <Card className="overflow-hidden">
        <div className="flex items-center gap-1 border-b border-[var(--border)] px-4 pt-3">
          {(["endpoints", "deliveries"] as const).map(item => (
            <button key={item} onClick={() => setTab(item)}
              className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium capitalize transition ${tab === item ? "border-[var(--primary)] text-[var(--foreground)]" : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}>
              {item} <span className="ml-1 rounded-full bg-[var(--muted)] px-1.5 text-[11px]">{item === "endpoints" ? webhooks.length : deliveries.length}</span>
            </button>
          ))}
        </div>

        {tab === "endpoints" ? (
          workspaceLoading || loading ? <LoadingState label="Loading endpoints" rows={3} />
            : error ? <ErrorState message={error} onRetry={load} />
            : webhooks.length === 0 ? (
              <EmptyState title="No webhooks yet" description="Create an endpoint to receive job events." icon={<Webhook className="size-5" />}
                action={tenantId ? <Button onClick={() => { setEditing(null); setModalOpen(true) }}><Plus className="size-4" /> Create webhook</Button> : undefined} />
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {webhooks.map(webhook => (
                  <li key={webhook.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                    <span className={`size-2 shrink-0 rounded-full ${webhook.enabled ? "bg-[var(--success)]" : "bg-[var(--muted-foreground)]/50"}`} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-sm text-[var(--foreground)]">{webhook.url}</p>
                      <p className="mt-0.5 flex flex-wrap gap-1 text-[11px] text-[var(--muted-foreground)]">
                        {webhook.eventTypes.map(event => <span key={event} className="rounded bg-[var(--muted)] px-1.5 py-0.5 font-mono">{event}</span>)}
                        <span className="ml-1">{webhook.enabled ? "Enabled" : "Disabled"} · created {formatDate(webhook.createdAt)}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button variant="ghost" size="icon" aria-label="Edit webhook" onClick={() => { setEditing(webhook); setModalOpen(true) }}><Pencil className="size-4" /></Button>
                      <Button variant="ghost" size="icon" aria-label="Delete webhook" onClick={() => setDeleting(webhook)}><Trash2 className="size-4 text-[var(--danger)]" /></Button>
                    </div>
                  </li>
                ))}
              </ul>
            )
        ) : (
          <>
            <Toolbar>
              <Select value={deliveryStatus} onChange={event => setDeliveryStatus(event.target.value)} className="h-9 w-52 text-xs">
                <option value="">All deliveries</option>
                <option value="DEAD_LETTER">Dead-lettered only</option>
              </Select>
              <Button variant="ghost" size="sm" onClick={load}>Refresh</Button>
            </Toolbar>
            {loading ? <LoadingState label="Loading deliveries" rows={4} />
              : error ? <ErrorState message={error} onRetry={load} />
              : deliveries.length === 0 ? <EmptyState title="No deliveries" description="Deliveries appear here once a webhook fires." icon={<Webhook className="size-5" />} />
              : (
                <ul className="divide-y divide-[var(--border)]">
                  {deliveries.map(delivery => (
                    <li key={delivery.id} className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <DeliveryStatusBadge status={delivery.deliveryStatus} />
                        <span className="font-mono text-xs text-[var(--foreground)]">{delivery.eventType}</span>
                        <span className="truncate text-[11px] text-[var(--muted-foreground)]">{delivery.webhookUrl}</span>
                        <span className="ml-auto text-[11px] text-[var(--muted-foreground)]">{formatDate(delivery.createdAt)} · retry {delivery.retryCount}/{delivery.maxRetries}{delivery.httpStatus ? ` · HTTP ${delivery.httpStatus}` : ""}</span>
                        <Button variant="outline" size="sm" onClick={() => replay(delivery)} disabled={replaying === delivery.id || delivery.deliveryStatus !== "DEAD_LETTER"}>
                          <RotateCw className={`size-3.5 ${replaying === delivery.id ? "animate-spin" : ""}`} /> Replay
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setExpanded(expanded === delivery.id ? "" : delivery.id)}>{expanded === delivery.id ? "Hide" : "Details"}</Button>
                      </div>
                      {delivery.errorMessage && <p className="mt-1 text-xs text-[var(--danger)]">{delivery.errorMessage}</p>}
                      {expanded === delivery.id && (
                        <div className="mt-2 grid gap-2 text-[11px] text-[var(--muted-foreground)] sm:grid-cols-2">
                          <div>Delivery <span className="font-mono text-[var(--foreground)]">{shortId(delivery.id)}</span></div>
                          <div>Job <span className="font-mono text-[var(--foreground)]">{shortId(delivery.jobId)}</span></div>
                          <div>Next retry <span className="text-[var(--foreground)]">{formatDate(delivery.nextRetryAt)}</span></div>
                          <div>Delivered <span className="text-[var(--foreground)]">{formatDate(delivery.deliveredAt)}</span></div>
                          {delivery.payload && <div className="sm:col-span-2"><JsonBlock value={delivery.payload} maxHeight="max-h-40" /></div>}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
          </>
        )}
      </Card>

      <WebhookModal isOpen={modalOpen} onClose={() => setModalOpen(false)} onSuccess={load} tenantId={tenantId} webhook={editing} />
      <ConfirmDialog isOpen={Boolean(deleting)} onClose={() => setDeleting(null)} variant="danger" title="Delete webhook" confirmText="Delete webhook"
        message={`Delete ${deleting?.url}? Pending deliveries for it stop being sent.`}
        onConfirm={async () => {
          if (!deleting) return
          try { await deleteWebhook(deleting.id); toast.success("Webhook deleted"); await load() }
          catch (err) { toast.error(err instanceof Error ? err.message : "Failed to delete webhook") }
        }} />
    </div>
  )
}
