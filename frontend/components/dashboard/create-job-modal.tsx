"use client"

import { useState } from "react"
import { Modal } from "@/components/ui/modal"
import { FormField } from "@/components/ui/form-field"
import { createJob } from "@/lib/api-client"
import toast from "react-hot-toast"

interface CreateJobModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function CreateJobModal({ isOpen, onClose, onSuccess }: CreateJobModalProps) {
  const [jobType, setJobType] = useState("sample-job")
  const [payload, setPayload] = useState("{}")
  const [priority, setPriority] = useState(5)
  const [scheduledAt, setScheduledAt] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const parsedPayload = JSON.parse(payload)
      await createJob({
        jobType,
        payload: parsedPayload,
        priority,
        scheduledAt: scheduledAt || undefined,
      })
      toast.success("Job created successfully")
      onSuccess()
      onClose()
      setJobType("sample-job")
      setPayload("{}")
      setPriority(5)
      setScheduledAt("")
    } catch (err: any) {
      setError(err.message || "Failed to create job")
      toast.error("Failed to create job")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Job" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Job Type" required>
          <select
            value={jobType}
            onChange={(e) => setJobType(e.target.value)}
            className="w-full bg-[var(--muted)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-white"
          >
            <option value="sample-job">Sample Job</option>
          </select>
        </FormField>

        <FormField label="Payload (JSON)" required>
          <textarea
            value={payload}
            onChange={(e) => setPayload(e.target.value)}
            rows={6}
            className="w-full bg-[var(--muted)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-white font-mono"
            placeholder='{"key": "value"}'
          />
        </FormField>

        <FormField label="Priority (1-10)">
          <input
            type="number"
            min="1"
            max="10"
            value={priority}
            onChange={(e) => setPriority(parseInt(e.target.value))}
            className="w-full bg-[var(--muted)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-white"
          />
        </FormField>

        <FormField label="Scheduled At (ISO 8601)">
          <input
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="w-full bg-[var(--muted)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-white"
          />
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
            {loading ? "Creating..." : "Create Job"}
          </button>
        </div>
      </form>
    </Modal>
  )
}
