"use client"

import { useEffect, useState } from "react"
import { CalendarClock, Clock, Pause, Play, RefreshCw, ArrowLeft, Pencil, ExternalLink, PlayCircle } from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import toast from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { LoadingState, ErrorState, EmptyState, Badge } from "@/components/ui"
import { JsonBlock, formatDate, relativeTime, shortId } from "@/components/dashboard/shared"
import { fetchSchedule, fetchJobs, updateScheduleState, triggerSchedule, type Schedule, type Job } from "@/lib/api-client"

export function ScheduleDetailPage({ scheduleId }: { scheduleId: string }) {
  const router = useRouter()
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [recentJobs, setRecentJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [acting, setActing] = useState(false)

  const load = async () => {
    setLoading(true); setError("")
    try {
      const scheduleData = await fetchSchedule(scheduleId)
      setSchedule(scheduleData)
      // Fetch jobs specifically created by this schedule
      const jobsData = await fetchJobs(undefined, scheduleId).catch(() => [])
      const relatedJobs = jobsData
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 100) // Show more jobs for history
      setRecentJobs(relatedJobs)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load schedule")
    } finally { setLoading(false) }
  }

  useEffect(() => { void load() }, [scheduleId])

  const toggle = async () => {
    if (!schedule) return
    setActing(true)
    try {
      const updated = await updateScheduleState(schedule.id, !schedule.enabled)
      setSchedule(updated)
      toast.success(schedule.enabled ? "Schedule paused" : "Schedule resumed")
      void load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update schedule")
    } finally { setActing(false) }
  }

  const trigger = async () => {
    if (!schedule) return
    setActing(true)
    try {
      await triggerSchedule(schedule.id)
      toast.success("Schedule triggered successfully")
      void load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to trigger schedule")
    } finally { setActing(false) }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.back()}><ArrowLeft className="size-4" /></Button>
        <div>
          <h1 className="text-lg font-semibold text-[var(--foreground)]">Schedule Details</h1>
          <p className="text-sm text-[var(--muted-foreground)]">{scheduleId ? `Schedule ${shortId(scheduleId)}` : "Loading..."}</p>
        </div>
        <div className="ml-auto flex gap-2">
          {schedule && (
            <>
              <Link href={`/dashboard/schedules/edit/${schedule.id}`}>
                <Button variant="outline"><Pencil className="size-4" /> Edit</Button>
              </Link>
              <Button variant="outline" onClick={trigger} disabled={acting}>
                <PlayCircle className="size-4" /> Trigger Now
              </Button>
              <Button variant="outline" onClick={toggle} disabled={acting}>
                {schedule.enabled ? <Pause className="size-4" /> : <Play className="size-4" />} {schedule.enabled ? "Pause" : "Resume"}
              </Button>
            </>
          )}
          <Button variant="outline" size="sm" onClick={load}><RefreshCw className="size-3.5" /> Refresh</Button>
        </div>
      </div>

      {loading ? <LoadingState label="Loading schedule" /> : error ? <ErrorState message={error} onRetry={load} /> : !schedule ? <EmptyState title="No schedule found" /> : (
        <div className="space-y-5">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
            <div className="flex flex-wrap items-center gap-2 mb-4">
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
          </div>

          {schedule.nextExecutionAt && (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 px-4 py-3">
              <Clock className="size-4 text-[var(--muted-foreground)]" />
              <span className="text-sm text-[var(--foreground)]">
                {schedule.enabled ? `Next run in ${relativeTime(schedule.nextExecutionAt)}` : "Schedule is paused"}
              </span>
            </div>
          )}

          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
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
            <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Payload</p>
              <JsonBlock value={schedule.payload} />
            </div>
          )}

          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)]">
            <div className="border-b border-[var(--border)] px-6 py-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Execution History ({recentJobs.length})</p>
            </div>
            {recentJobs.length === 0 ? (
              <div className="p-6">
                <p className="text-sm text-[var(--muted-foreground)]">No jobs created by this schedule yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-left text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                      <th className="px-4 py-2.5 font-semibold">Executed</th>
                      <th className="px-4 py-2.5 font-semibold">Completed</th>
                      <th className="px-4 py-2.5 font-semibold">Duration</th>
                      <th className="px-4 py-2.5 font-semibold">Attempts</th>
                      <th className="px-4 py-2.5 font-semibold">Job ID</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {recentJobs.map(job => {
                      const completedAt = job.lastExecutionCompletedAt || job.completedAt
                      const duration = completedAt && job.lastExecutionStartedAt
                        ? Math.round((new Date(completedAt).getTime() - new Date(job.lastExecutionStartedAt).getTime()) / 1000)
                        : null
                      return (
                        <tr key={job.id} className="hover:bg-[var(--muted)]/50">
                          <td className="px-4 py-3">
                            <Badge tone={job.status === "SUCCEEDED" ? "success" : job.status === "FAILED" ? "danger" : "info"}>
                              {job.status === "SUCCEEDED" ? "Success" : job.status === "FAILED" ? "Failed" : job.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--muted-foreground)]">
                            {formatDate(job.createdAt)}
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--muted-foreground)]">
                            {completedAt ? formatDate(completedAt) : "-"}
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--muted-foreground)]">
                            {duration != null ? `${duration}s` : "-"}
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--muted-foreground)]">
                            {job.attemptCount}/{job.maxAttempts}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-[var(--muted-foreground)]">
                            {shortId(job.id)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-1.5">
                              <Link href={`/dashboard/jobs/${job.id}`}>
                                <Button variant="ghost" size="sm">Details</Button>
                              </Link>
                              <Link href={`/dashboard/jobs/${job.id}`}>
                                <Button variant="ghost" size="icon"><ExternalLink className="size-3.5" /></Button>
                              </Link>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
