"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, Clock3, ListChecks, Plus, Webhook, XCircle } from "lucide-react"
import { Card, EmptyState, ErrorState, LoadingState } from "@/components/ui"
import { Stat, JobStatusBadge, formatDate, relativeTime } from "@/components/dashboard/shared"
import { useWorkspace } from "@/components/dashboard/workspace-context"
import { fetchJobs, fetchSchedules, fetchWebhooks, type Job, type Schedule, type WebhookEndpoint } from "@/lib/api-client"

export function OverviewPage() {
  const { tenantId, tenant, loading: workspaceLoading } = useWorkspace()
  const [jobs, setJobs] = useState<Job[]>([])
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [webhooks, setWebhooks] = useState<WebhookEndpoint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    if (!tenantId) { setLoading(false); return }
    setLoading(true); setError("")
    try {
      const [jobData, scheduleData, webhookData] = await Promise.all([
        fetchJobs(tenantId), fetchSchedules(tenantId), fetchWebhooks(tenantId),
      ])
      setJobs(jobData); setSchedules(scheduleData); setWebhooks(webhookData)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load overview")
    } finally { setLoading(false) }
  }, [tenantId])

  useEffect(() => { void load() }, [load])

  const succeeded = jobs.filter(job => job.status === "SUCCEEDED").length
  const failed = jobs.filter(job => job.status === "FAILED" || job.status === "DEAD_LETTERED").length
  const running = jobs.filter(job => job.status === "RUNNING" || job.status === "QUEUED").length
  const successRate = jobs.length ? Math.round((succeeded / jobs.length) * 100) : 0
  const recent = [...jobs].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 6)

  if (workspaceLoading) return <LoadingState label="Loading overview" rows={4} />
  if (!tenantId) return <EmptyState title="No workspace yet" description="Create a workspace to start scheduling work." />
  if (loading) return <LoadingState label="Loading overview" rows={4} />
  if (error) return <ErrorState message={error} onRetry={load} />

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Jobs" value={String(jobs.length)} detail={`${running} active`} icon={<ListChecks className="size-4" />} tone="info" />
        <Stat label="Success rate" value={`${successRate}%`} detail={`${succeeded} succeeded`} icon={<CheckCircle2 className="size-4" />} tone="success" />
        <Stat label="Needs attention" value={String(failed)} detail="Failed or dead-lettered" icon={<XCircle className="size-4" />} tone="danger" />
        <Stat label="Active schedules" value={String(schedules.filter(item => item.enabled).length)} detail={`${schedules.length} total`} icon={<Clock3 className="size-4" />} tone="warning" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--foreground)]">Recent jobs</h2>
              <p className="text-xs text-[var(--muted-foreground)]">Latest work in {tenant?.name}</p>
            </div>
            <Link href="/dashboard/jobs" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)]">View all <ArrowRight className="size-3" /></Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState title="No jobs yet" description="Submit your first job to see activity here." icon={<Activity className="size-5" />} />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {recent.map(job => (
                <li key={job.id}>
                  <Link href={`/dashboard/jobs`} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-[var(--muted)]/60">
                    <JobStatusBadge status={job.status} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--foreground)]">{job.title || job.jobType}</span>
                    <span className="hidden text-xs text-[var(--muted-foreground)] sm:inline">{relativeTime(job.createdAt)}</span>
                    <ArrowRight className="size-3.5 text-[var(--muted-foreground)]" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="font-display text-base font-semibold text-[var(--foreground)]">System status</h2>
            <p className="text-xs text-[var(--muted-foreground)]">Live checks for this workspace</p>
            <div className="mt-4 space-y-3">
              {[
                ["API gateway", "Connected", true],
                ["Job workers", running > 0 ? "Processing" : jobs.length ? "Idle" : "Waiting for work", true],
                ["Webhook delivery", webhooks.length ? `${webhooks.length} endpoint${webhooks.length === 1 ? "" : "s"}` : "Not configured", webhooks.length > 0],
              ].map(([name, detail, ok]) => (
                <div key={String(name)} className="flex items-center gap-3">
                  <span className={`size-2 rounded-full ${ok ? "bg-[var(--success)]" : "bg-[var(--muted-foreground)]/50"}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-[var(--foreground)]">{name}</p>
                    <p className="text-[11px] text-[var(--muted-foreground)]">{detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="font-display text-base font-semibold text-[var(--foreground)]">Quick actions</h2>
            <p className="text-xs text-[var(--muted-foreground)]">Common operational tasks</p>
            <div className="mt-4 grid gap-2">
              {[
                { href: "/dashboard/jobs", icon: <Plus className="size-4" />, title: "Submit a job", text: "Run a one-off HTTP request" },
                { href: "/dashboard/schedules", icon: <Clock3 className="size-4" />, title: "Create a schedule", text: "Recurring work on a cron" },
                { href: "/dashboard/webhooks", icon: <Webhook className="size-4" />, title: "Add a webhook", text: "Listen for job events" },
                { href: "/dashboard/dead-letters", icon: <AlertTriangle className="size-4" />, title: "Review dead letters", text: "Retry or inspect failures" },
              ].map(action => (
                <Link key={action.href} href={action.href} className="flex items-center gap-3 rounded-lg border border-[var(--border)] p-3 hover:bg-[var(--muted)]">
                  <span className="grid size-8 place-items-center rounded-md bg-[var(--primary)]/10 text-[var(--primary)]">{action.icon}</span>
                  <span className="min-w-0"><span className="block text-xs font-semibold text-[var(--foreground)]">{action.title}</span><span className="block text-[11px] text-[var(--muted-foreground)]">{action.text}</span></span>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-[var(--foreground)]">Upcoming schedules</h2>
            <p className="text-xs text-[var(--muted-foreground)]">Next runs across this workspace</p>
          </div>
          <Link href="/dashboard/schedules" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)]">Manage <ArrowRight className="size-3" /></Link>
        </div>
        {schedules.length === 0 ? <EmptyState title="No schedules" description="Create a schedule to run work on a cron expression." /> : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {[...schedules].sort((a, b) => new Date(a.nextExecutionAt ?? 0).getTime() - new Date(b.nextExecutionAt ?? 0).getTime()).slice(0, 6).map(schedule => (
              <li key={schedule.id} className="rounded-lg border border-[var(--border)] px-3 py-2.5">
                <Link href="/dashboard/schedules" className="flex items-center gap-2 hover:bg-[var(--muted)]/60 rounded">
                  <span className={`size-2 rounded-full ${schedule.enabled ? "bg-[var(--success)]" : "bg-[var(--muted-foreground)]/50"}`} />
                  <span className="truncate text-sm font-medium text-[var(--foreground)]">{schedule.title || schedule.jobType}</span>
                  <code className="ml-auto rounded bg-[var(--muted)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted-foreground)]">{schedule.cronExpression}</code>
                </Link>
                <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">{schedule.enabled ? `Next ${formatDate(schedule.nextExecutionAt)}` : "Paused"}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
