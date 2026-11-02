"use client"

import { useState } from "react"
import { Modal } from "@/components/ui/modal"
import { FormField } from "@/components/ui/form-field"
import { createSchedule } from "@/lib/api-client"
import toast from "react-hot-toast"

interface CreateScheduleModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function CreateScheduleModal({ isOpen, onClose, onSuccess }: CreateScheduleModalProps) {
  const [jobType, setJobType] = useState("sample-job")
  const [cronExpression, setCronExpression] = useState("0 * * * *")
  const [timezone, setTimezone] = useState("UTC")
  const [payload, setPayload] = useState("{}")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const parsedPayload = JSON.parse(payload)
      await createSchedule({
        jobType,
        cronExpression,
        timezone,
        payload: parsedPayload,
      })
      toast.success("Schedule created successfully")
      onSuccess()
      onClose()
      setJobType("sample-job")
      setCronExpression("0 * * * *")
      setTimezone("UTC")
      setPayload("{}")
    } catch (err: any) {
      setError(err.message || "Failed to create schedule")
      toast.error("Failed to create schedule")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Schedule" size="lg">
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

        <FormField label="Cron Expression" required>
          <input
            type="text"
            value={cronExpression}
            onChange={(e) => setCronExpression(e.target.value)}
            placeholder="0 * * * *"
            className="w-full bg-[var(--muted)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-white font-mono"
          />
          <p className="text-xs text-[var(--muted-foreground)] mt-1">Example: 0 * * * * (every hour)</p>
        </FormField>

        <FormField label="Timezone" required>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full bg-[var(--muted)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-white"
          >
            <option value="UTC">UTC</option>
            <option value="America/New_York">America/New_York</option>
            <option value="America/Los_Angeles">America/Los_Angeles</option>
            <option value="Europe/London">Europe/London</option>
            <option value="Asia/Tokyo">Asia/Tokyo</option>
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
            {loading ? "Creating..." : "Create Schedule"}
          </button>
        </div>
      </form>
    </Modal>
  )
}
