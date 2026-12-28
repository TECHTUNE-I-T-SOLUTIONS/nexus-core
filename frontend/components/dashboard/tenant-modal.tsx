"use client"

import { FormEvent, useState } from "react"
import toast from "react-hot-toast"
import { Modal } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"
import { Field, Input } from "@/components/ui/field"
import { createTenant } from "@/lib/api-client"

export function TenantModal({ isOpen, onClose, onSuccess }: { isOpen: boolean; onClose: () => void; onSuccess: () => void }) {
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(""); setSaving(true)
    try {
      await createTenant(name.trim())
      toast.success("Workspace created")
      setName(""); onSuccess(); onClose()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create workspace"
      setError(message); toast.error(message)
    } finally { setSaving(false) }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create workspace" description="Workspaces group jobs, schedules and webhooks."
      footer={<>
        <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button type="submit" form="tenant-form" disabled={saving || name.trim().length < 2}>{saving ? "Creating…" : "Create workspace"}</Button>
      </>}>
      <form id="tenant-form" onSubmit={submit} className="space-y-4">
        <Field label="Workspace name" required hint="2–100 characters">
          <Input value={name} onChange={event => setName(event.target.value)} placeholder="Acme production" autoFocus />
        </Field>
        {error && <p role="alert" className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
      </form>
    </Modal>
  )
}
