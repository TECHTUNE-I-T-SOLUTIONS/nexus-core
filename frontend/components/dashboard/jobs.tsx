"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Ban, ListChecks, Plus, RotateCcw, Search, Pencil, ExternalLink } from "lucide-react"
import toast from "react-hot-toast"
import { Card, EmptyState, ErrorState, LoadingState } from "@/components/ui"
import { Button } from "@/components/ui/button"
import { Input, Select } from "@/components/ui/field"
import { JobStatusBadge, PageHeader, Toolbar, formatDate, shortId } from "@/components/dashboard/shared"
import { JobDetailModal } from "@/components/dashboard/job-detail-modal"
import { useWorkspace } from "@/components/dashboard/workspace-context"
import { cancelJob, fetchJobs, retryJob, type Job } from "@/lib/api-client"

const statuses = ["", "PENDING", "SCHEDULED", "QUEUED", "RUNNING", "SUCCEEDED", "FAILED", "RETRY_WAIT", "CANCELLED", "DEAD_LETTERED"]
const cancellable = new Set(["PENDING", "SCHEDULED", "QUEUED", "RUNNING", "RETRY_WAIT"])
const retryable = new Set(["RETRY_WAIT"])

export function JobsPage() {
  const { tenantId, loading: workspaceLoading } = useWorkspace()
  const [jobs, setJobs] = useState<Job[]>([])
  const [status, setStatus] = useState("")
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [detailId, setDetailId] = useState<string>()
  const [busyId, setBusyId] = useState("")

  const load = useCallback(async () => {
    setLoading(true); setError("")
    try { setJobs(await fetchJobs(tenantId || undefined)) }
    catch (err) { setError(err instanceof Error ? err.message : "Failed to load jobs") }
    finally { setLoading(false) }
  }, [tenantId])

  useEffect(() => { void load() }, [load])

  const filtered = useMemo(() => jobs.filter(job =>
    (!status || job.status === status) &&
    (!search || job.id.toLowerCase().includes(search.toLowerCase()) || job.jobType.toLowerCase().includes(search.toLowerCase()))
  ), [jobs, status, search])

  const act = async (job: Job, action: "cancel" | "retry") => {
    setBusyId(job.id)
    try {
      await (action === "cancel" ? cancelJob(job.id) : retryJob(job.id))
      toast.success(action === "cancel" ? "Job cancelled" : "Job queued for retry")
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed")
    } finally { setBusyId("") }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Jobs" description="Inspect, cancel and retry every job in this workspace."
        actions={<Link href="/dashboard/jobs/create"><Button disabled={!tenantId}><Plus className="size-4" /> Submit job</Button></Link>} />

      <Card className="overflow-hidden">
        <Toolbar>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <Input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by ID or type" className="h-9 w-56 pl-8 text-xs" />
            </div>
            <Select value={status} onChange={event => setStatus(event.target.value)} className="h-9 w-44 text-xs">
              {statuses.map(item => <option key={item} value={item}>{item ? item.replaceAll("_", " ") : "All statuses"}</option>)}
            </Select>
          </div>
          <span className="text-xs text-[var(--muted-foreground)]">{filtered.length} of {jobs.length} jobs</span>
        </Toolbar>

        {workspaceLoading || loading ? <LoadingState label="Loading jobs" rows={5} />
          : error ? <ErrorState message={error} onRetry={load} />
          : filtered.length === 0 ? (
            <EmptyState title={jobs.length ? "No matching jobs" : "No jobs yet"}
              description={jobs.length ? "Adjust the filters to see more." : "Submit your first job to get started."}
              icon={<ListChecks className="size-5" />}
              action={!jobs.length && tenantId ? <Link href="/dashboard/jobs/create"><Button><Plus className="size-4" /> Submit job</Button></Link> : undefined} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-left text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold">Job</th>
                    <th className="px-4 py-2.5 font-semibold">Attempts</th>
                    <th className="px-4 py-2.5 font-semibold">Created</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filtered.map(job => (
                    <tr key={job.id} className="hover:bg-[var(--muted)]/50">
                      <td className="px-4 py-3"><JobStatusBadge status={job.status} /></td>
                      <td className="px-4 py-3">
                        <button onClick={() => setDetailId(job.id)} className="text-left">
                          <span className="block font-medium text-[var(--foreground)]">{job.title || job.jobType}</span>
                          <span className="block font-mono text-[11px] text-[var(--muted-foreground)]">{shortId(job.id)} · priority {job.priority}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--muted-foreground)]">{job.attemptCount}/{job.maxAttempts}</td>
                      <td className="px-4 py-3 text-xs text-[var(--muted-foreground)]">{formatDate(job.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <Button variant="ghost" size="sm" onClick={() => setDetailId(job.id)}>View</Button>
                          <Link href={`/dashboard/jobs/${job.id}`}>
                            <Button variant="ghost" size="sm"><ExternalLink className="size-3.5" /></Button>
                          </Link>
                          <Link href={`/dashboard/jobs/edit/${job.id}`}>
                            <Button variant="ghost" size="sm"><Pencil className="size-3.5" /></Button>
                          </Link>
                          {cancellable.has(job.status) && <Button variant="outline" size="sm" onClick={() => act(job, "cancel")} disabled={busyId === job.id}><Ban className="size-3.5" /> Cancel</Button>}
                          {retryable.has(job.status) && <Button variant="outline" size="sm" onClick={() => act(job, "retry")} disabled={busyId === job.id}><RotateCcw className="size-3.5" /> Retry</Button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </Card>

      <JobDetailModal isOpen={Boolean(detailId)} onClose={() => setDetailId(undefined)} jobId={detailId} onChanged={load} />
    </div>
  )
}
