"use client"

import { FormEvent, useState } from "react"
import { Copy, KeyRound } from "lucide-react"
import toast from "react-hot-toast"
import { Modal } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"
import { Field, Input } from "@/components/ui/field"
import { createApiKey, type CreatedApiKey } from "@/lib/api-client"

const scopeOptions = ["jobs:read", "jobs:write", "jobs:cancel", "jobs:retry", "schedules:read", "schedules:write", "webhooks:read", "webhooks:write", "api_keys:read", "api_keys:write"]

export function ApiKeyModal({ isOpen, onClose, onSuccess, tenantId }: { isOpen: boolean; onClose: () => void; onSuccess: () => void; tenantId: string }) {
  const [scopes, setScopes] = useState<string[]>(["jobs:read", "jobs:write"])
  const [expiresInDays, setExpiresInDays] = useState(90)
  const [created, setCreated] = useState<CreatedApiKey | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const toggle = (scope: string) => setScopes(current => current.includes(scope) ? current.filter(item => item !== scope) : [...current, scope])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(""); setSaving(true)
    try {
      if (!tenantId) throw new Error("Select a workspace first")
      if (!scopes.length) throw new Error("Choose at least one scope")
      setCreated(await createApiKey(tenantId, scopes, expiresInDays))
      onSuccess()
      toast.success("API key created")
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create API key"
      setError(message); toast.error(message)
    } finally { setSaving(false) }
  }

  const close = () => { setCreated(null); onClose() }

  return (
    <Modal isOpen={isOpen} onClose={close} title="Create API key" description={created ? "Copy the secret now — it is shown once." : "Scoped credentials for the NEXUS API."}
      footer={created
        ? <Button onClick={close}>Done</Button>
        : <><Button variant="ghost" onClick={close} disabled={saving}>Cancel</Button><Button type="submit" form="api-key-form" disabled={saving || !tenantId}>{saving ? "Creating…" : "Create key"}</Button></>}>
      {created ? (
        <div className="space-y-3">
          <div className="rounded-lg border border-[var(--warning)]/40 bg-[var(--warning)]/10 px-3 py-2 text-xs text-[var(--warning)]">
            This secret cannot be retrieved again. Store it in your secrets manager.
          </div>
          <Field label="Secret">
            <div className="flex gap-2">
              <Input readOnly value={created.secret} className="font-mono" />
              <Button type="button" variant="outline" size="icon" aria-label="Copy secret" onClick={() => { void navigator.clipboard.writeText(created.secret); toast.success("Copied") }}><Copy className="size-4" /></Button>
            </div>
          </Field>
          <Field label="Public key ID"><Input readOnly value={created.publicKeyId} className="font-mono" /></Field>
          {created.expiresAt && <p className="text-xs text-[var(--muted-foreground)]">Expires {new Date(created.expiresAt).toLocaleString()}</p>}
        </div>
      ) : (
        <form id="api-key-form" onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Scopes <span className="text-[var(--danger)]">*</span></p>
            <div className="grid gap-2 sm:grid-cols-2">
              {scopeOptions.map(scope => (
                <label key={scope} className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm hover:bg-[var(--muted)]">
                  <input type="checkbox" checked={scopes.includes(scope)} onChange={() => toggle(scope)} className="size-4 accent-[var(--primary)]" />
                  <span className="font-mono text-xs">{scope}</span>
                </label>
              ))}
            </div>
          </div>
          <Field label="Expires in" hint="days"><Input type="number" min={1} max={3650} value={expiresInDays} onChange={event => setExpiresInDays(Number(event.target.value))} /></Field>
          <p className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]"><KeyRound className="size-3.5" /> Keys are bound to the selected workspace.</p>
          {error && <p role="alert" className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
        </form>
      )}
    </Modal>
  )
}
