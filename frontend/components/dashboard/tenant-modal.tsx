"use client"

import { FormEvent, useState } from "react"
import { Building2, Sparkles, CheckCircle2 } from "lucide-react"
import toast from "react-hot-toast"
import { Modal } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"
import { Field, Input } from "@/components/ui/field"
import { createTenant } from "@/lib/api-client"

export function TenantModal({ isOpen, onClose, onSuccess, isOnboarding = false }: { isOpen: boolean; onClose: () => void; onSuccess: () => void; isOnboarding?: boolean }) {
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

  if (isOnboarding) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} size="lg" title="Create your first workspace" description="Let's get you started by creating a workspace for your jobs."
        footer={<>
          <Button type="submit" form="tenant-form" disabled={saving || name.trim().length < 2} className="w-full">
            {saving ? "Creating workspace..." : "Create workspace"} <Sparkles className="size-4 ml-2" />
          </Button>
        </>}>
        <form id="tenant-form" onSubmit={submit} className="space-y-6">
          <div className="flex justify-center gap-4 py-4">
            <div className="flex size-16 items-center justify-center rounded-2xl border-2 border-[var(--primary)] bg-[var(--primary)]/10">
              <Building2 className="size-8 text-[var(--primary)]" />
            </div>
          </div>
          <div className="text-center">
            <p className="text-sm text-[var(--muted-foreground)]">
              Your workspace will hold all your jobs, schedules, and webhooks. Give it a meaningful name to stay organized.
            </p>
          </div>
          <Field label="Workspace name" required hint="2–100 characters">
            <Input 
              value={name} 
              onChange={event => setName(event.target.value)} 
              placeholder="My production workspace" 
              autoFocus 
              className="text-center text-lg"
            />
          </Field>
          {error && <p role="alert" className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-4 py-3 text-sm text-[var(--danger)]">{error}</p>}
        </form>
      </Modal>
    )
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
