"use client"

import { FormEvent, useState } from "react"
import Link from "next/link"
import { ArrowLeft, CheckCircle2, Globe, Shield, Bell, XCircle, Webhook, Zap } from "lucide-react"
import toast from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { Field, Input } from "@/components/ui/field"
import { createWebhook } from "@/lib/api-client"
import { useWorkspace } from "@/components/dashboard/workspace-context"

const eventOptions = [
  { id: "job.succeeded", label: "Job Succeeded", description: "When a job completes successfully", icon: CheckCircle2 },
  { id: "job.failed", label: "Job Failed", description: "When a job fails after all retries", icon: XCircle },
  { id: "job.dead_lettered", label: "Job Dead Lettered", description: "When a job is moved to dead letter queue", icon: XCircle },
  { id: "job.cancelled", label: "Job Cancelled", description: "When a job is cancelled", icon: XCircle },
  { id: "webhook.delivery_failed", label: "Webhook Delivery Failed", description: "When webhook delivery fails", icon: Bell },
]

export default function CreateWebhookPage() {
  const { tenantId } = useWorkspace()
  const [url, setUrl] = useState("")
  const [secret, setSecret] = useState("")
  const [events, setEvents] = useState<string[]>(["job.succeeded", "job.failed"])
  const [enabled, setEnabled] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [urlError, setUrlError] = useState("")

  const validateUrl = (value: string) => {
    if (!value.trim()) {
      setUrlError("")
      return
    }
    if (!/^https?:\/\//i.test(value.trim())) {
      setUrlError("URL must start with http:// or https://")
    } else {
      setUrlError("")
    }
  }

  const toggle = (event: string) => setEvents(current => current.includes(event) ? current.filter(item => item !== event) : [...current, event])

  const submit = async (formEvent: FormEvent) => {
    formEvent.preventDefault()
    setError(""); setSaving(true)
    try {
      if (!tenantId) throw new Error("Select a workspace first")
      if (!/^https?:\/\//i.test(url.trim())) throw new Error("Enter an http(s) URL")
      if (!events.length) throw new Error("Choose at least one event")
      const generated = secret.trim() || `whsec_${crypto.randomUUID().replaceAll("-", "")}`
      await createWebhook({ tenantId, url: url.trim(), eventTypes: events, secret: generated })
      toast.success("Webhook created successfully")
      window.location.href = "/dashboard/webhooks"
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save webhook"
      setError(message); toast.error(message)
    } finally { setSaving(false) }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/dashboard/webhooks" className="rounded-lg border border-[var(--border)] p-2 hover:bg-[var(--muted)]">
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--foreground)]">Create Webhook</h1>
          <p className="text-sm text-[var(--muted-foreground)]">Receive signed events from your jobs</p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-6">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
          <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">Endpoint Configuration</h2>
          
          <div>
            <Field label="Endpoint URL" required>
              <Input 
                type="url" 
                value={url} 
                onChange={(e) => { setUrl(e.target.value); validateUrl(e.target.value) }} 
                placeholder="https://api.example.com/webhooks/nexus"
                className={urlError ? "border-[var(--danger)]" : ""}
              />
            </Field>
            {urlError && (
              <p className="mt-1 flex items-center gap-1 text-xs text-[var(--danger)]">
                <XCircle className="size-3" />
                {urlError}
              </p>
            )}
            {url && !urlError && (
              <p className="mt-1 flex items-center gap-1 text-xs text-[var(--success)]">
                <CheckCircle2 className="size-3" />
                Valid URL
              </p>
            )}
          </div>

          <Field label="Signing secret" hint="Auto-generated if blank (16+ characters)" className="mt-4">
            <Input 
              type="password" 
              value={secret} 
              onChange={event => setSecret(event.target.value)} 
              placeholder="Leave blank to auto-generate" 
            />
          </Field>

          <div className="mt-6 rounded-lg border border-[var(--border)] bg-[var(--muted)]/40 p-4">
            <div className="flex items-start gap-3">
              <Shield className="size-5 text-[var(--primary)] mt-0.5" />
              <div>
                <p className="text-sm font-medium text-[var(--foreground)]">Security Information</p>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  All webhook deliveries are signed with HMAC-SHA256 using your secret. 
                  Verify the signature in your endpoint to ensure the request is authentic.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
          <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">Event Subscriptions</h2>
          <p className="mb-4 text-sm text-[var(--muted-foreground)]">Select the events you want to receive notifications for</p>
          
          <div className="grid gap-3 sm:grid-cols-2">
            {eventOptions.map((event) => (
              <label
                key={event.id}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition ${
                  events.includes(event.id)
                    ? "border-[var(--primary)] bg-[var(--primary)]/5"
                    : "border-[var(--border)] hover:bg-[var(--muted)]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={events.includes(event.id)}
                  onChange={() => toggle(event.id)}
                  className="mt-1 size-4 accent-[var(--primary)]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <event.icon className="size-4 text-[var(--primary)]" />
                    <span className="font-medium text-[var(--foreground)]">{event.label}</span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">{event.description}</p>
                  <code className="mt-2 block text-[10px] font-mono text-[var(--muted-foreground)]">{event.id}</code>
                </div>
              </label>
            ))}
          </div>

          {!events.length && (
            <p className="mt-4 flex items-center gap-2 text-sm text-[var(--warning)]">
              <Bell className="size-4" />
              Select at least one event to subscribe to
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
          <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">Status</h2>
          
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={enabled}
              onChange={event => setEnabled(event.target.checked)}
              className="size-4 accent-[var(--primary)]"
            />
            <div>
              <span className="font-medium text-[var(--foreground)]">Enable webhook</span>
              <p className="text-xs text-[var(--muted-foreground)]">Webhook will be active immediately after creation</p>
            </div>
          </label>
        </div>

        {error && (
          <div className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-4">
            <p className="text-sm text-[var(--danger)]">{error}</p>
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          <Link href="/dashboard/webhooks">
            <Button type="button" variant="ghost" disabled={saving}>
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={saving || !tenantId || !events.length || urlError !== ""}>
            {saving ? "Creating..." : "Create Webhook"}
          </Button>
        </div>
      </form>
    </div>
  )
}
