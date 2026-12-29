"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { CalendarClock, Pause, Pencil, Play, Plus, Trash2, ExternalLink } from "lucide-react"
import toast from "react-hot-toast"
import { Card, EmptyState, ErrorState, LoadingState } from "@/components/ui"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { PageHeader, Toolbar, formatDate, relativeTime } from "@/components/dashboard/shared"
import { ScheduleDetailModal } from "@/components/dashboard/schedule-detail-modal"
import { useWorkspace } from "@/components/dashboard/workspace-context"
import { deleteSchedule, fetchSchedules, updateScheduleState, type Schedule } from "@/lib/api-client"

export function SchedulesPage() {
  const { tenantId, loading: workspaceLoading } = useWorkspace()
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [deleting, setDeleting] = useState<Schedule | null>(null)
  const [busyId, setBusyId] = useState("")
  const [detailId, setDetailId] = useState<string>()

  const load = useCallback(async () => {
    if (!tenantId) { setSchedules([]); setLoading(false); return }
    setLoading(true); setError("")
    try { setSchedules(await fetchSchedules(tenantId)) }
    catch (err) { setError(err instanceof Error ? err.message : "Failed to load schedules") }
    finally { setLoading(false) }
  }, [tenantId])

  useEffect(() => { void load() }, [load])

  const toggle = async (schedule: Schedule) => {
    setBusyId(schedule.id)
    try {
      await updateScheduleState(schedule.id, !schedule.enabled)
      toast.success(schedule.enabled ? "Schedule paused" : "Schedule resumed")
      await load()
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed to update schedule") }
    finally { setBusyId("") }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Schedules" description="Recurring jobs on a cron expression, with pause and resume."
        actions={<Link href="/dashboard/schedules/create"><Button disabled={!tenantId}><Plus className="size-4" /> Create schedule</Button></Link>} />

      <Card className="overflow-hidden">
        <Toolbar>
          <span className="text-xs text-[var(--muted-foreground)]">{schedules.length} schedules · {schedules.filter(item => item.enabled).length} active</span>
          <Button variant="ghost" size="sm" onClick={load}>Refresh</Button>
        </Toolbar>
        {workspaceLoading || loading ? <LoadingState label="Loading schedules" rows={4} />
          : error ? <ErrorState message={error} onRetry={load} />
          : schedules.length === 0 ? (
            <EmptyState title="No schedules yet" description="Create a schedule to run work automatically." icon={<CalendarClock className="size-5" />}
              action={tenantId ? <Link href="/dashboard/schedules/create"><Button><Plus className="size-4" /> Create schedule</Button></Link> : undefined} />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {schedules.map(schedule => (
                <li key={schedule.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                  <span className={`size-2 shrink-0 rounded-full ${schedule.enabled ? "bg-[var(--success)]" : "bg-[var(--muted-foreground)]/50"}`} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-[var(--foreground)]">{schedule.title || schedule.jobType}</span>
                      <code className="rounded bg-[var(--muted)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--muted-foreground)]">{schedule.cronExpression}</code>
                      <span className="text-[11px] text-[var(--muted-foreground)]">{schedule.timezone}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                      {schedule.enabled ? <>Next run {formatDate(schedule.nextExecutionAt)} · {relativeTime(schedule.nextExecutionAt)}</> : "Paused"}
                      {schedule.jobPriority != null && <> · priority {schedule.jobPriority}</>}
                      {schedule.jobMaxAttempts != null && <> · {schedule.jobMaxAttempts} attempts</>}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button variant="ghost" size="sm" onClick={() => setDetailId(schedule.id)}>View</Button>
                    <Link href={`/dashboard/schedules/${schedule.id}`}>
                      <Button variant="ghost" size="icon" aria-label="Open details"><ExternalLink className="size-4" /></Button>
                    </Link>
                    <Link href={`/dashboard/schedules/edit/${schedule.id}`}>
                      <Button variant="ghost" size="icon" aria-label="Edit schedule"><Pencil className="size-4" /></Button>
                    </Link>
                    <Button variant="outline" size="sm" onClick={() => toggle(schedule)} disabled={busyId === schedule.id}>
                      {schedule.enabled ? <Pause className="size-3.5" /> : <Play className="size-3.5" />} {schedule.enabled ? "Pause" : "Resume"}
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Delete schedule" onClick={() => setDeleting(schedule)}><Trash2 className="size-4 text-[var(--danger)]" /></Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
      </Card>

      <ConfirmDialog isOpen={Boolean(deleting)} onClose={() => setDeleting(null)} variant="danger" title="Delete schedule" confirmText="Delete schedule"
        message={`Delete the schedule for "${deleting?.jobType}"? Jobs it already created are kept.`}
        onConfirm={async () => {
          if (!deleting) return
          try { await deleteSchedule(deleting.id); toast.success("Schedule deleted"); await load() }
          catch (err) { toast.error(err instanceof Error ? err.message : "Failed to delete schedule") }
        }} />

      <ScheduleDetailModal isOpen={Boolean(detailId)} onClose={() => setDetailId(undefined)} scheduleId={detailId} onChanged={load} />
    </div>
  )
}
