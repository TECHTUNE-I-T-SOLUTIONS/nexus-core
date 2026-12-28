"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { AlertTriangle } from "lucide-react"
import { Card, EmptyState, ErrorState, LoadingState } from "@/components/ui"
import { Button } from "@/components/ui/button"
import { JobStatusBadge, PageHeader, Toolbar, formatDate, shortId } from "@/components/dashboard/shared"
import { JobDetailModal } from "@/components/dashboard/job-detail-modal"
import { useWorkspace } from "@/components/dashboard/workspace-context"
import { fetchJobs, type Job } from "@/lib/api-client"

export function DeadLettersPage() {
  const { tenantId, loading: workspaceLoading } = useWorkspace()
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [detailId, setDetailId] = useState<string>()

  const load = useCallback(async () => {
    setLoading(true); setError("")
    try { setJobs(await fetchJobs(tenantId || undefined)) }
    catch (err) { setError(err instanceof Error ? err.message : "Failed to load dead letters") }
    finally { setLoading(false) }
  }, [tenantId])

  useEffect(() => { void load() }, [load])

  const dead = useMemo(() => jobs.filter(job => job.status === "DEAD_LETTERED"), [jobs])

  return (
    <div className="space-y-5">
      <PageHeader title="Dead letters" description="Jobs that exhausted their attempts. Inspect the failure details and payload before deciding what to do next." />
      <Card className="overflow-hidden">
        <Toolbar>
          <span className="text-xs text-[var(--muted-foreground)]">{dead.length} dead-lettered jobs</span>
          <Button variant="ghost" size="sm" onClick={load}>Refresh</Button>
        </Toolbar>
        {workspaceLoading || loading ? <LoadingState label="Loading dead letters" rows={4} />
          : error ? <ErrorState message={error} onRetry={load} />
          : dead.length === 0 ? (
            <EmptyState title="Nothing dead-lettered" description="Jobs land here after their final failed attempt." icon={<AlertTriangle className="size-5" />} />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {dead.map(job => (
                <li key={job.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                  <JobStatusBadge status={job.status} />
                  <div className="min-w-0 flex-1">
                    <button onClick={() => setDetailId(job.id)} className="block text-left text-sm font-medium text-[var(--foreground)] hover:underline">{job.jobType} <span className="font-mono text-[11px] text-[var(--muted-foreground)]">{shortId(job.id)}</span></button>
                    <p className="mt-0.5 truncate text-xs text-[var(--muted-foreground)]">{job.lastErrorMessage || "No error recorded"} · {formatDate(job.updatedAt ?? job.createdAt)}</p>
                  </div>
                  <span className="text-[11px] text-[var(--muted-foreground)]">{job.attemptCount}/{job.maxAttempts} attempts</span>
                  <Button variant="ghost" size="sm" onClick={() => setDetailId(job.id)}>Inspect</Button>
                </li>
              ))}
            </ul>
          )}
      </Card>
      <JobDetailModal isOpen={Boolean(detailId)} onClose={() => setDetailId(undefined)} jobId={detailId} onChanged={load} />
    </div>
  )
}
