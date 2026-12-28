"use client"

import { FormEvent, useEffect, useState } from "react"
import toast from "react-hot-toast"
import { Modal } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"
import { Field, Input } from "@/components/ui/field"
import { createWebhook, updateWebhook, type WebhookEndpoint } from "@/lib/api-client"

const eventOptions = ["job.succeeded", "job.failed", "job.dead_lettered", "job.cancelled", "webhook.delivery_failed"]

export function WebhookModal({ isOpen, onClose, onSuccess, tenantId, webhook }: { isOpen: boolean; onClose: () => void; onSuccess: () => void; tenantId: string; webhook?: WebhookEndpoint | null }) {
  const editing = Boolean(webhook)
  const [url, setUrl] = useState("")
  const [secret, setSecret] = useState("")
  const [events, setEvents] = useState<string[]>(["job.succeeded", "job.failed"])
  const [enabled, setEnabled] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!isOpen) return
    setError(""); setUrl(webhook?.url ?? ""); setEvents(webhook?.eventTypes ?? ["job.succeeded", "job.failed"]); setEnabled(webhook?.enabled ?? true); setSecret("")
  }, [isOpen, webhook])

  const toggle = (event: string) => setEvents(current => current.includes(event) ? current.filter(item => item !== event) : [...current, event])

  const submit = async (formEvent: FormEvent) => {
    formEvent.preventDefault()
    setError(""); setSaving(true)
    try {
      if (!tenantId) throw new Error("Select a workspace first")
      if (!/^https?:\/\//i.test(url.trim())) throw new Error("Enter an http(s) URL")
      if (!events.length) throw new Error("Choose at least one event")
      if (editing && webhook) {
        await updateWebhook(webhook.id, { url: url.trim(), eventTypes: events, enabled, ...(secret.trim() ? { secret: secret.trim() } : {}) })
      } else {
        const generated = secret.trim() || `whsec_${crypto.randomUUID().replaceAll("-", "")}`
        await createWebhook({ tenantId, url: url.trim(), eventTypes: events, secret: generated })
      }
      toast.success(editing ? "Webhook updated" : "Webhook created")
      onSuccess(); onClose()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save webhook"
      setError(message); toast.error(message)
    } finally { setSaving(false) }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editing ? "Edit webhook" : "Create webhook"} description="Receive signed events from your jobs."
      footer={<>
        <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button type="submit" form="webhook-form" disabled={saving || !tenantId}>{saving ? "Saving…" : editing ? "Save changes" : "Create webhook"}</Button>
      </>}>
      <form id="webhook-form" onSubmit={submit} className="space-y-4">
        <Field label="Endpoint URL" required><Input type="url" value={url} onChange={event => setUrl(event.target.value)} placeholder="https://api.example.com/webhooks/nexus" /></Field>
        <Field label={editing ? "Signing secret" : "Signing secret"} hint={editing ? "leave blank to keep" : "auto-generated if blank"}>
          <Input type="password" value={secret} onChange={event => setSecret(event.target.value)} placeholder={editing ? "••••••••" : "16+ characters"} />
        </Field>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Events <span className="text-[var(--danger)]">*</span></p>
          <div className="grid gap-2 sm:grid-cols-2">
            {eventOptions.map(event => (
              <label key={event} className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm hover:bg-[var(--muted)]">
                <input type="checkbox" checked={events.includes(event)} onChange={() => toggle(event)} className="size-4 accent-[var(--primary)]" />
                <span className="font-mono text-xs">{event}</span>
              </label>
            ))}
          </div>
          <Input value={events.filter(event => !eventOptions.includes(event)).join(", ")} readOnly placeholder="Custom event types appear here" className="hidden" />
        </div>
        {editing && (
          <label className="flex items-center gap-2 text-sm text-[var(--foreground)]">
            <input type="checkbox" checked={enabled} onChange={event => setEnabled(event.target.checked)} className="size-4 accent-[var(--primary)]" />
            Endpoint enabled
          </label>
        )}
        {error && <p role="alert" className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
      </form>
    </Modal>
  )
}
