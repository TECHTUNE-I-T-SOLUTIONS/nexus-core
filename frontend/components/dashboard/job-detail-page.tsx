"use client"

import { useEffect, useState } from "react"
import { Ban, RefreshCw, RotateCcw, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { LoadingState, ErrorState, EmptyState, Badge } from "@/components/ui"
import { JobStatusBadge, JsonBlock, formatDate, shortId } from "@/components/dashboard/shared"
import { cancelJob, fetchJob, fetchJobAttempts, retryJob, type ExecutionAttempt, type Job } from "@/lib/api-client"

const cancellable = new Set(["PENDING", "SCHEDULED", "QUEUED", "RUNNING", "RETRY_WAIT"])
const retryable = new Set(["FAILED", "DEAD_LETTERED", "CANCELLED"])

export function JobDetailPage({ jobId }: { jobId: string }) {
  const router = useRouter()
  const [job, setJob] = useState<Job | null>(null)
  const [attempts, setAttempts] = useState<ExecutionAttempt[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [acting, setActing] = useState(false)

  const load = async () => {
    setLoading(true); setError("")
    try {
      const [jobData, attemptData] = await Promise.all([fetchJob(jobId), fetchJobAttempts(jobId).catch(() => [])])
      setJob(jobData); setAttempts(attemptData)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load job")
    } finally { setLoading(false) }
  }

  useEffect(() => { void load() }, [jobId])

  const act = async (action: "cancel" | "retry") => {
    if (!job) return
    setActing(true)
    try {
      const updated = action === "cancel" ? await cancelJob(job.id) : await retryJob(job.id)
      setJob(updated)
      toast.success(action === "cancel" ? "Job cancelled" : "Job queued for retry")
      void load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed")
    } finally { setActing(false) }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.back()}><ArrowLeft className="size-4" /></Button>
        <div>
          <h1 className="text-lg font-semibold text-[var(--foreground)]">Job Details</h1>
          <p className="text-sm text-[var(--muted-foreground)]">{jobId ? `Job ${shortId(jobId)}` : "Loading..."}</p>
        </div>
        <div className="ml-auto flex gap-2">
          {job && (
            <>
              {retryable.has(job.status) && <Button variant="outline" onClick={() => act("retry")} disabled={acting}><RotateCcw className="size-4" /> Retry</Button>}
              {cancellable.has(job.status) && <Button variant="danger" onClick={() => act("cancel")} disabled={acting}><Ban className="size-4" /> Cancel</Button>}
            </>
          )}
          <Button variant="outline" size="sm" onClick={load}><RefreshCw className="size-3.5" /> Refresh</Button>
        </div>
      </div>

      {loading ? <LoadingState label="Loading job" /> : error ? <ErrorState message={error} onRetry={load} /> : !job ? <EmptyState title="No job found" /> : (
        <div className="space-y-5">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <JobStatusBadge status={job.status} />
              <Badge tone="info">{job.jobType}</Badge>
              <span className="text-xs text-[var(--muted-foreground)]">Priority {job.priority} · Attempt {job.attemptCount}/{job.maxAttempts}</span>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
              {[
                ["Job ID", job.id], ["Workspace", job.tenantId], ["Worker", job.workerId || "Unclaimed"],
                ["Created", formatDate(job.createdAt)], ["Scheduled", formatDate(job.scheduledAt)],
                ["Last run started", formatDate(job.lastExecutionStartedAt)],
                ["Last run finished", formatDate(job.lastExecutionCompletedAt)], ["Completed", formatDate(job.completedAt)],
                ["Updated", formatDate(job.updatedAt)],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">{label}</dt>
                  <dd className="mt-0.5 truncate font-mono text-xs text-[var(--foreground)]" title={String(value)}>{String(value)}</dd>
                </div>
              ))}
            </dl>
          </div>

          {job.lastErrorMessage && (
            <div className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-6">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Last error</p>
              <p className="text-sm text-[var(--danger)]">{job.lastErrorMessage}</p>
            </div>
          )}

          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Payload</p>
            <JsonBlock value={job.payload ?? {}} />
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Execution Attempts ({attempts.length})</p>
            {attempts.length === 0 ? <p className="text-sm text-[var(--muted-foreground)]">No execution attempts recorded.</p> : (
              <ul className="space-y-2">
                {attempts.map(attempt => (
                  <li key={attempt.id} className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={attempt.outcome === "SUCCESS" ? "success" : attempt.outcome === "RUNNING" ? "info" : "danger"}>#{attempt.attemptNumber} {attempt.outcome}</Badge>
                      <span className="text-[var(--muted-foreground)]">{formatDate(attempt.startedAt)} → {formatDate(attempt.completedAt)}</span>
                      <span className="ml-auto font-mono text-[var(--muted-foreground)]">worker {shortId(attempt.workerId)}</span>
                    </div>
                    {attempt.errorMessage && <p className="mt-1 text-[var(--danger)]">{attempt.errorMessage}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
