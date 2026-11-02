"use client"

import { useState } from "react"
import { Modal } from "@/components/ui/modal"
import { FormField } from "@/components/ui/form-field"
import { createWebhook } from "@/lib/api-client"
import toast from "react-hot-toast"

interface CreateWebhookModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function CreateWebhookModal({ isOpen, onClose, onSuccess }: CreateWebhookModalProps) {
  const [url, setUrl] = useState("")
  const [eventTypes, setEventTypes] = useState<string[]>(["JOB_COMPLETED"])
  const [secret, setSecret] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleEventTypeToggle = (event: string) => {
    setEventTypes(prev => 
      prev.includes(event) 
        ? prev.filter(e => e !== event)
        : [...prev, event]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      await createWebhook({
        url,
        eventTypes,
        secret: secret || undefined,
      })
      toast.success("Webhook created successfully")
      onSuccess()
      onClose()
      setUrl("")
      setEventTypes(["JOB_COMPLETED"])
      setSecret("")
    } catch (err: any) {
      setError(err.message || "Failed to create webhook")
      toast.error("Failed to create webhook")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Webhook" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Endpoint URL" required>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://your-endpoint.com/webhook"
            className="w-full bg-[var(--muted)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-white"
          />
        </FormField>

        <FormField label="Event Types" required>
          <div className="space-y-2">
            {["JOB_COMPLETED", "JOB_FAILED", "JOB_STARTED"].map(event => (
              <label key={event} className="flex items-center gap-2 text-sm text-white">
                <input
                  type="checkbox"
                  checked={eventTypes.includes(event)}
                  onChange={() => handleEventTypeToggle(event)}
                  className="rounded border-[var(--border)]"
                />
                {event}
              </label>
            ))}
          </div>
        </FormField>

        <FormField label="Secret (Optional)">
          <input
            type="text"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="Optional secret for webhook signature"
            className="w-full bg-[var(--muted)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-white"
          />
          <p className="text-xs text-[var(--muted-foreground)] mt-1">Leave empty to auto-generate a secret</p>
        </FormField>

        {error && <p className="text-sm text-[var(--danger)]">{error}</p>}

        <div className="flex justify-end gap-3 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-[var(--muted-foreground)] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-sm bg-[var(--primary)] hover:bg-blue-600 text-white rounded-lg disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create Webhook"}
          </button>
        </div>
      </form>
    </Modal>
  )
}
