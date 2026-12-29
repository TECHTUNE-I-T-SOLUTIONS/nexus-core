"use client"

import { FormEvent, useEffect, useState, use } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, CheckCircle2, FlaskConical, RefreshCw, XCircle, Clock, Zap, Plus, Trash2, ChevronDown, Settings } from "lucide-react"
import toast from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { Field, Input, Select, Textarea } from "@/components/ui/field"
import { JsonBlock } from "@/components/dashboard/shared"
import { fetchJob, updateJob, type Job } from "@/lib/api-client"
import { useWorkspace } from "@/components/dashboard/workspace-context"

const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"]

function parseObject(text: string, label: string): Record<string, string> {
  const parsed = JSON.parse(text || "{}")
  if (parsed === null || Array.isArray(parsed) || typeof parsed !== "object") throw new Error(`${label} must be a JSON object`)
  for (const [key, value] of Object.entries(parsed)) if (typeof value !== "string") throw new Error(`${label}.${key} must be text`)
  return parsed as Record<string, string>
}

export default function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const { tenantId } = useWorkspace()
  const { id } = use(params)
  const [job, setJob] = useState<Job | null>(null)
  const [loading, setLoading] = useState(true)
  const [title, setTitle] = useState("")
  const [method, setMethod] = useState("POST")
  const [url, setUrl] = useState("")
  const [headers, setHeaders] = useState<{ key: string; value: string }[]>([{ key: "Content-Type", value: "application/json" }])
  const [body, setBody] = useState("{}")
  const [query, setQuery] = useState("{}")
  const [priority, setPriority] = useState(5)
  const [maxAttempts, setMaxAttempts] = useState(3)
  const [timeoutSeconds, setTimeoutSeconds] = useState(30)
  const [activeTab, setActiveTab] = useState<"common" | "advanced">("common")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [urlError, setUrlError] = useState("")
  const [authEnabled, setAuthEnabled] = useState(false)
  const [authUsername, setAuthUsername] = useState("")
  const [authPassword, setAuthPassword] = useState("")

  useEffect(() => {
    const loadJob = async () => {
      try {
        const data = await fetchJob(id)
        setJob(data)
        // Prefill form from job data
        if (data.title) setTitle(data.title)
        setPriority(data.priority)
        setMaxAttempts(data.maxAttempts)
        if (data.timeoutSeconds) setTimeoutSeconds(data.timeoutSeconds)
        
        // Parse payload if it's http-request
        if (data.jobType === "http-request" && data.payload) {
          const payload = data.payload as any
          if (payload.url) setUrl(payload.url)
          if (payload.method) setMethod(payload.method)
          if (payload.headers) {
            const headerEntries = Object.entries(payload.headers).map(([key, value]) => ({ key, value: String(value) }))
            setHeaders(headerEntries.length > 0 ? headerEntries : [{ key: "Content-Type", value: "application/json" }])
          }
          if (payload.body) setBody(typeof payload.body === "string" ? payload.body : JSON.stringify(payload.body))
          if (payload.query) setQuery(typeof payload.query === "string" ? payload.query : JSON.stringify(payload.query))
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load job")
        toast.error("Failed to load job")
      } finally {
        setLoading(false)
      }
    }
    loadJob()
  }, [id])

  const validateUrl = (value: string) => {
    if (!value.trim()) {
      setUrlError("")
      return
    }
    if (!/^https?:\/\//i.test(value.trim())) {
      setUrlError("URL must start with http:// or https://")
    } else {
      setUrlError("")
    }
  }

  const addHeader = () => {
    setHeaders([...headers, { key: "", value: "" }])
  }

  const removeHeader = (index: number) => {
    setHeaders(headers.filter((_, i) => i !== index))
  }

  const updateHeader = (index: number, field: "key" | "value", value: string) => {
    const newHeaders = [...headers]
    newHeaders[index][field] = value
    setHeaders(newHeaders)
  }

  const buildPayload = () => {
    if (!url.trim()) throw new Error("Enter the request URL")
    if (!/^https?:\/\//i.test(url.trim())) throw new Error("URL must start with http:// or https://")
    const headersObj: Record<string, string> = {}
    headers.forEach(h => {
      if (h.key.trim()) headersObj[h.key.trim()] = h.value
    })
    
    // Add Basic Auth header if enabled
    if (authEnabled && authUsername && authPassword) {
      const credentials = btoa(`${authUsername}:${authPassword}`)
      headersObj["Authorization"] = `Basic ${credentials}`
    }
    
    const parsedQuery = parseObject(query, "Query params")
    return {
      url: url.trim(),
      method,
      headers: headersObj,
      body: method === "GET" || method === "HEAD" ? "" : body,
      query: parsedQuery,
    }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(""); setSaving(true)
    try {
      if (!tenantId) throw new Error("Select a workspace before submitting")
      // Note: Jobs cannot be edited after submission in the current API
      // This would require an update endpoint in the backend
      toast.error("Jobs cannot be edited after submission. Create a new job instead.")
      router.push("/dashboard/jobs")
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update job"
      setError(message); toast.error(message)
    } finally { setSaving(false) }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 animate-pulse rounded-lg bg-[var(--muted)]" />
          <div className="space-y-2">
            <div className="h-6 w-48 animate-pulse rounded bg-[var(--muted)]" />
            <div className="h-4 w-64 animate-pulse rounded bg-[var(--muted)]" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !job) {
    return (
      <div className="mx-auto max-w-6xl">
        <div className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-6">
          <p className="text-sm text-[var(--danger)]">{error || "Job not found"}</p>
          <Link href="/dashboard/jobs" className="mt-4 inline-block">
            <Button variant="ghost">Back to Jobs</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/dashboard/jobs" className="rounded-lg border border-[var(--border)] p-2 hover:bg-[var(--muted)]">
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--foreground)]">Edit Job</h1>
          <p className="text-sm text-[var(--muted-foreground)]">Job ID: {job.id.slice(0, 8)}...</p>
        </div>
      </div>

      <div className="rounded-lg border border-[var(--warning)]/30 bg-[var(--warning)]/10 p-4 mb-6">
        <p className="text-sm text-[var(--warning)]">
          <strong>Note:</strong> Jobs cannot be edited after submission. This page is read-only. To make changes, create a new job with the desired configuration.
        </p>
      </div>

      <form onSubmit={submit} className="space-y-6">
        {/* Tabs */}
        <div className="flex gap-1 border-b border-[var(--border)]">
          <button
            type="button"
            onClick={() => setActiveTab("common")}
            className={`px-4 py-2 text-sm font-medium transition ${activeTab === "common" ? "border-b-2 border-[var(--primary)] text-[var(--primary)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
          >
            <span className="flex items-center gap-2"><Zap className="size-4" /> Common</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("advanced")}
            className={`px-4 py-2 text-sm font-medium transition ${activeTab === "advanced" ? "border-b-2 border-[var(--primary)] text-[var(--primary)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
          >
            <span className="flex items-center gap-2"><Settings className="size-4" /> Advanced</span>
          </button>
        </div>

        {/* Common Tab */}
        {activeTab === "common" && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
            <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">Job Configuration</h2>
            
            <Field label="Title (optional)">
              <Input 
                value={title} 
                onChange={e => setTitle(e.target.value)} 
                placeholder="Descriptive name"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
              <Field label="Method">
                <Select value={method} onChange={event => setMethod(event.target.value)} disabled>
                  {methods.map(item => <option key={item}>{item}</option>)}
                </Select>
              </Field>
              <div>
                <Field label="URL" required>
                  <Input 
                    value={url} 
                    onChange={(e) => { setUrl(e.target.value); validateUrl(e.target.value) }} 
                    placeholder="https://api.example.com/hook"
                    className={urlError ? "border-[var(--danger)]" : ""}
                    disabled
                  />
                </Field>
                {urlError && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-[var(--danger)]">
                    <XCircle className="size-3" />
                    {urlError}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-medium text-[var(--foreground)]">Headers</label>
              </div>
              <div className="space-y-2">
                  {headers.map((header, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        placeholder="Header name"
                        value={header.key}
                        onChange={(e) => updateHeader(index, "key", e.target.value)}
                        className="flex-1"
                        disabled
                      />
                      <Input
                        placeholder="Header value"
                        value={header.value}
                        onChange={(e) => updateHeader(index, "value", e.target.value)}
                        className="flex-1"
                        disabled
                      />
                    </div>
                  ))}
                </div>
              </div>

              <Field label="Query params" hint="JSON object" className="mt-4">
                <Textarea rows={3} value={query} onChange={event => setQuery(event.target.value)} placeholder={'{ "page": "1" }'} disabled />
              </Field>

              {method !== "GET" && method !== "HEAD" && (
                <div className="mt-4">
                  <Field label="Request body">
                    <Textarea 
                      value={body} 
                      onChange={e => setBody(e.target.value)} 
                      placeholder="{}"
                      rows={6}
                      disabled
                    />
                  </Field>
                </div>
              )}
          </div>
        )}

        {/* Advanced Tab */}
        {activeTab === "advanced" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
              <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">Execution Settings</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Priority" hint="0–10">
                  <Input type="number" min={0} max={10} value={priority} onChange={event => setPriority(Number(event.target.value))} disabled />
                </Field>
                <Field label="Max attempts" hint="≥ 1">
                  <Input type="number" min={1} max={20} value={maxAttempts} onChange={event => setMaxAttempts(Number(event.target.value))} disabled />
                </Field>
                <Field label="Timeout" hint="seconds">
                  <Input type="number" min={1} max={86400} value={timeoutSeconds} onChange={event => setTimeoutSeconds(Number(event.target.value))} disabled />
                </Field>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
              <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">HTTP Authentication</h2>
              <div className="flex items-center gap-2 mb-4">
                <input
                  type="checkbox"
                  id="auth-enabled"
                  checked={false}
                  disabled
                  className="size-4"
                />
                <label htmlFor="auth-enabled" className="text-sm font-medium text-[var(--muted-foreground)]">
                  Requires HTTP authentication (disabled for edit)
                </label>
              </div>
              <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                HTTP authentication can only be configured when creating a new job.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-4">
            <p className="text-sm text-[var(--danger)]">{error}</p>
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          <Link href="/dashboard/jobs">
            <Button type="button" variant="ghost">Cancel</Button>
          </Link>
          <Link href="/dashboard/jobs/create">
            <Button type="button">Create New Job with Similar Settings</Button>
          </Link>
        </div>
      </form>
    </div>
  )
}
