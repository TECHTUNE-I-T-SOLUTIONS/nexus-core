"use client"

import { useEffect, useState } from "react"
import { CalendarClock, Clock, Pause, Play, RefreshCw } from "lucide-react"
import toast from "react-hot-toast"
import { Modal } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"
import { LoadingState, ErrorState, EmptyState, Badge } from "@/components/ui"
import { JsonBlock, formatDate, relativeTime, shortId } from "@/components/dashboard/shared"
import { fetchSchedule, fetchJobs, updateScheduleState, type Schedule, type Job } from "@/lib/api-client"

export function ScheduleDetailModal({ isOpen, onClose, scheduleId, onChanged }: { isOpen: boolean; onClose: () => void; scheduleId?: string; onChanged: () => void }) {
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [recentJobs, setRecentJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [acting, setActing] = useState(false)

  const load = async () => {
    if (!scheduleId) return
    setLoading(true); setError("")
    try {
      const scheduleData = await fetchSchedule(scheduleId)
      setSchedule(scheduleData)
      // Fetch recent jobs for this workspace
      const jobsData = await fetchJobs(scheduleData.tenantId || "").catch(() => [])
      // Filter jobs that might be related to this schedule (by matching job type and recent creation)
      const relatedJobs = jobsData
        .filter(job => job.jobType === scheduleData.jobType)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 10)
      setRecentJobs(relatedJobs)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load schedule")
    } finally { setLoading(false) }
  }

  useEffect(() => { if (isOpen && scheduleId) void load() }, [isOpen, scheduleId]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = async () => {
    if (!schedule) return
    setActing(true)
    try {
      const updated = await updateScheduleState(schedule.id, !schedule.enabled)
      setSchedule(updated)
      toast.success(schedule.enabled ? "Schedule paused" : "Schedule resumed")
      onChanged(); void load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update schedule")
    } finally { setActing(false) }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" title="Schedule detail" description={scheduleId ? `Schedule ${shortId(scheduleId)}` : undefined}
      footer={schedule ? <>
        <Button variant="ghost" onClick={onClose}>Close</Button>
        <Button variant="outline" onClick={toggle} disabled={acting}>
          {schedule.enabled ? <Pause className="size-4" /> : <Play className="size-4" />} {schedule.enabled ? "Pause" : "Resume"}
        </Button>
      </> : <Button variant="ghost" onClick={onClose}>Close</Button>}>
      {loading ? <LoadingState label="Loading schedule" /> : error ? <ErrorState message={error} onRetry={load} /> : !schedule ? <EmptyState title="No schedule selected" /> : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={schedule.enabled ? "success" : "neutral"}>{schedule.enabled ? "Active" : "Paused"}</Badge>
            <Badge tone="info">{schedule.jobType}</Badge>
            <span className="text-xs text-[var(--muted-foreground)]">Created {formatDate(schedule.createdAt)}</span>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
            {[
              ["Schedule ID", schedule.id],
              ["Workspace", schedule.tenantId],
              ["Title", schedule.title || "Untitled"],
              ["Job Type", schedule.jobType],
              ["Cron Expression", schedule.cronExpression],
              ["Timezone", schedule.timezone],
              ["Created", formatDate(schedule.createdAt)],
              ["Updated", formatDate(schedule.updatedAt)],
              ["Next Execution", formatDate(schedule.nextExecutionAt)],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">{label}</dt>
                <dd className="mt-0.5 truncate font-mono text-xs text-[var(--foreground)]" title={String(value)}>{String(value)}</dd>
              </div>
            ))}
          </dl>
          {schedule.nextExecutionAt && (
            <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 px-3 py-2">
              <Clock className="size-4 text-[var(--muted-foreground)]" />
              <span className="text-sm text-[var(--foreground)]">
                {schedule.enabled ? `Next run in ${relativeTime(schedule.nextExecutionAt)}` : "Schedule is paused"}
              </span>
            </div>
          )}
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Job Configuration</p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {schedule.jobPriority != null && (
                <div>
                  <dt className="text-[11px] text-[var(--muted-foreground)]">Priority</dt>
                  <dd className="font-mono text-xs">{schedule.jobPriority}</dd>
                </div>
              )}
              {schedule.jobMaxAttempts != null && (
                <div>
                  <dt className="text-[11px] text-[var(--muted-foreground)]">Max Attempts</dt>
                  <dd className="font-mono text-xs">{schedule.jobMaxAttempts}</dd>
                </div>
              )}
              {schedule.jobTimeoutSeconds != null && (
                <div>
                  <dt className="text-[11px] text-[var(--muted-foreground)]">Timeout</dt>
                  <dd className="font-mono text-xs">{schedule.jobTimeoutSeconds}s</dd>
                </div>
              )}
            </dl>
          </div>
          {schedule.payload != null && (
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Payload</p>
              <JsonBlock value={schedule.payload} />
            </div>
          )}
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Recent Jobs ({recentJobs.length})</p>
            {recentJobs.length === 0 ? (
              <p className="text-sm text-[var(--muted-foreground)]">No jobs created by this schedule yet.</p>
            ) : (
              <ul className="space-y-2">
                {recentJobs.map(job => (
                  <li key={job.id} className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={job.status === "SUCCEEDED" ? "success" : job.status === "FAILED" ? "danger" : "info"}>{job.status}</Badge>
                      <span className="text-[var(--muted-foreground)]">{formatDate(job.createdAt)}</span>
                      <span className="ml-auto font-mono text-[var(--muted-foreground)]">{shortId(job.id)}</span>
                    </div>
                    {job.lastErrorMessage && <p className="mt-1 text-[var(--danger)]">{job.lastErrorMessage}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={load}><RefreshCw className="size-3.5" /> Refresh</Button>
        </div>
      )}
    </Modal>
  )
}
