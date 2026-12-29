"use client"

import { FormEvent, useState } from "react"
import Link from "next/link"
import { ArrowLeft, CheckCircle2, FlaskConical, RefreshCw, XCircle, Clock, Zap, Shield, Globe, Plus, Trash2, ChevronDown, Calendar, Bell, Settings } from "lucide-react"
import toast from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { Field, Input, Select, Textarea } from "@/components/ui/field"
import { JsonBlock } from "@/components/dashboard/shared"
import { createJob, testJobRequest, type TestJobResult } from "@/lib/api-client"
import { useWorkspace } from "@/components/dashboard/workspace-context"

const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"]

const urlPresets = [
  { label: "Health Check", url: "https://api.example.com/health", method: "GET" },
  { label: "Data Sync", url: "https://api.example.com/sync", method: "POST" },
  { label: "Report Generation", url: "https://api.example.com/reports/generate", method: "POST" },
  { label: "Cleanup", url: "https://api.example.com/cleanup", method: "POST" },
]

export default function CreateJobPage() {
  const { tenantId } = useWorkspace()
  const [title, setTitle] = useState("")
  const [method, setMethod] = useState("POST")
  const [url, setUrl] = useState("")
  const [headers, setHeaders] = useState<{ key: string; value: string }[]>([{ key: "Content-Type", value: "application/json" }])
  const [body, setBody] = useState("{}")
  const [payload, setPayload] = useState("{}")
  const [priority, setPriority] = useState(5)
  const [maxAttempts, setMaxAttempts] = useState(3)
  const [timeoutSeconds, setTimeoutSeconds] = useState(30)
  const [scheduledAt, setScheduledAt] = useState("")
  const [enableJob, setEnableJob] = useState(true)
  const [saveHistory, setSaveHistory] = useState(true)
  const [expiresAt, setExpiresAt] = useState("")
  const [test, setTest] = useState<TestJobResult | null>(null)
  const [testing, setTesting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [urlError, setUrlError] = useState("")
  const [activeTab, setActiveTab] = useState<"common" | "advanced" | "schedule">("common")
  const [authEnabled, setAuthEnabled] = useState(false)
  const [authUsername, setAuthUsername] = useState("")
  const [authPassword, setAuthPassword] = useState("")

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
    
    return { url: url.trim(), method, headers: headersObj, body: method === "GET" || method === "HEAD" ? "" : body }
  }

  const runTest = async () => {
    setTesting(true); setError(""); setTest(null)
    try {
      if (!tenantId) throw new Error("Select a workspace first")
      const payloadObj = buildPayload()
      const result = await testJobRequest({ tenantId, jobType: "http-request", payload: payloadObj, priority, timeoutSeconds })
      setTest(result)
      if (result.accepted) {
        toast.success("Test request succeeded")
      } else {
        toast.error("Test request failed")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Test request failed")
      toast.error("Test request failed")
    } finally { setTesting(false) }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(""); setSaving(true)
    try {
      if (!tenantId) throw new Error("Select a workspace before submitting")
      await createJob({
        tenantId, jobType: "http-request", title: title || undefined, payload: buildPayload(), priority, maxAttempts, timeoutSeconds,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
      })
      toast.success("Job submitted successfully")
      window.location.href = "/dashboard/jobs"
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to submit job"
      setError(message); toast.error(message)
    } finally { setSaving(false) }
  }

  const applyPreset = (preset: typeof urlPresets[0]) => {
    setUrl(preset.url)
    setMethod(preset.method)
    setUrlError("")
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/dashboard/jobs" className="rounded-lg border border-[var(--border)] p-2 hover:bg-[var(--muted)]">
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--foreground)]">Create Job</h1>
          <p className="text-sm text-[var(--muted-foreground)]">Submit a one-time job to the worker pool</p>
        </div>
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
            onClick={() => setActiveTab("schedule")}
            className={`px-4 py-2 text-sm font-medium transition ${activeTab === "schedule" ? "border-b-2 border-[var(--primary)] text-[var(--primary)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
          >
            <span className="flex items-center gap-2"><Clock className="size-4" /> Schedule</span>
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
          <div className="space-y-6">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
              <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">Job Configuration</h2>
              
              <Field label="Title (optional)">
                <Input 
                  value={title} 
                  onChange={e => setTitle(e.target.value)} 
                  placeholder="Give your job a descriptive name"
                />
              </Field>

              <div className="mb-4">
                    <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">Quick Presets</label>
                    <div className="flex flex-wrap gap-2">
                      {urlPresets.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => applyPreset(preset)}
                          className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm hover:bg-[var(--muted)]"
                        >
                          <Zap className="size-4 text-[var(--primary)]" />
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
                    <Field label="Method">
                      <Select value={method} onChange={event => setMethod(event.target.value)}>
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
                        />
                      </Field>
                      {urlError && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-[var(--danger)]">
                          <XCircle className="size-3" />
                          {urlError}
                        </p>
                      )}
                      {url && !urlError && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-[var(--success)]">
                          <CheckCircle2 className="size-3" />
                          Valid URL
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between">
                      <label className="text-sm font-medium text-[var(--foreground)]">Headers</label>
                      <button
                        type="button"
                        onClick={addHeader}
                        className="flex items-center gap-1 text-xs text-[var(--primary)] hover:text-[var(--primary)]/80"
                      >
                        <Plus className="size-3" /> Add header
                      </button>
                    </div>
                    <div className="space-y-2">
                      {headers.map((header, index) => (
                        <div key={index} className="flex gap-2">
                          <Input
                            placeholder="Header name"
                            value={header.key}
                            onChange={(e) => updateHeader(index, "key", e.target.value)}
                            className="flex-1"
                          />
                          <Input
                            placeholder="Header value"
                            value={header.value}
                            onChange={(e) => updateHeader(index, "value", e.target.value)}
                            className="flex-1"
                          />
                          {headers.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeHeader(index)}
                              className="rounded-lg border border-[var(--border)] p-2 hover:bg-[var(--muted)]"
                            >
                              <Trash2 className="size-4 text-[var(--danger)]" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {method !== "GET" && method !== "HEAD" && (
                    <Field label="Request body">
                      <Textarea rows={5} value={body} onChange={event => setBody(event.target.value)} />
                    </Field>
                  )}
                </div>

            <div className="flex items-center gap-4 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableJob}
                  onChange={(e) => setEnableJob(e.target.checked)}
                  className="size-4 rounded border-[var(--border)]"
                />
                <span className="text-sm text-[var(--foreground)]">Enable job</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveHistory}
                  onChange={(e) => setSaveHistory(e.target.checked)}
                  className="size-4 rounded border-[var(--border)]"
                />
                <span className="text-sm text-[var(--foreground)]">Save responses in job history</span>
              </label>
            </div>
          </div>
        )}

        {/* Schedule Tab */}
        {activeTab === "schedule" && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
            <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">Execution Schedule</h2>
            
            <div className="space-y-4">
              <Field label="Run at" hint="Optional: Leave empty for immediate execution">
                <Input type="datetime-local" value={scheduledAt} onChange={event => setScheduledAt(event.target.value)} />
              </Field>

              <Field label="Schedule expires" hint="Optional: When should this job no longer be valid?">
                <Input type="datetime-local" value={expiresAt} onChange={event => setExpiresAt(event.target.value)} />
              </Field>

              <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 p-4">
                <p className="text-sm text-[var(--muted-foreground)]">
                  <strong className="text-[var(--foreground)]">Note:</strong> For recurring jobs, use the Schedules page instead. This page is for one-time jobs with optional scheduling.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Advanced Tab */}
        {activeTab === "advanced" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
              <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">Execution Settings</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Priority" hint="0–10 (higher = more important)">
                  <Input type="number" min={0} max={10} value={priority} onChange={event => setPriority(Number(event.target.value))} />
                </Field>
                <Field label="Max attempts" hint="Retry limit">
                  <Input type="number" min={1} max={20} value={maxAttempts} onChange={event => setMaxAttempts(Number(event.target.value))} />
                </Field>
                <Field label="Timeout" hint="seconds">
                  <Input type="number" min={1} max={86400} value={timeoutSeconds} onChange={event => setTimeoutSeconds(Number(event.target.value))} />
                </Field>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
              <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">HTTP Authentication</h2>
              <div className="flex items-center gap-2 mb-4">
                <input
                  type="checkbox"
                  id="auth-enabled"
                  checked={authEnabled}
                  onChange={(e) => setAuthEnabled(e.target.checked)}
                  className="size-4"
                />
                <label htmlFor="auth-enabled" className="text-sm font-medium text-[var(--foreground)]">
                  Requires HTTP authentication
                </label>
              </div>
              {authEnabled && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Username" required>
                    <Input
                      value={authUsername}
                      onChange={(e) => setAuthUsername(e.target.value)}
                      placeholder="Enter username"
                    />
                  </Field>
                  <Field label="Password" required>
                    <Input
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Enter password"
                    />
                  </Field>
                </div>
              )}
              <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                If enabled, Basic Authentication will be added to the request headers.
              </p>
            </div>
          </div>
        )}

        {/* Test Section */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--foreground)]">Test Request</h2>
              <p className="text-sm text-[var(--muted-foreground)]">Send a test request before submitting the job</p>
            </div>
            <Button type="button" variant="outline" onClick={runTest} disabled={testing || !tenantId}>
              {testing ? <RefreshCw className="size-4 animate-spin" /> : <FlaskConical className="size-4" />}
              {testing ? "Sending..." : "Send Test"}
            </Button>
          </div>

          {test && (
            <div className={`mt-4 rounded-lg border p-4 ${test.accepted ? "border-[var(--success)]/40 bg-[var(--success)]/5" : "border-[var(--danger)]/40 bg-[var(--danger)]/5"}`}>
              <div className="flex items-center gap-3">
                {test.accepted ? (
                  <CheckCircle2 className="size-5 text-[var(--success)]" />
                ) : (
                  <XCircle className="size-5 text-[var(--danger)]" />
                )}
                <div>
                  <p className="font-medium text-[var(--foreground)]">
                    {test.accepted ? `Success (${test.status})` : `Failed${test.status ? ` (${test.status})` : ""}`}
                  </p>
                  <p className="text-sm text-[var(--muted-foreground)]">{test.durationMs} ms · {method} {url}</p>
                </div>
              </div>
              {test.error && (
                <p className="mt-3 text-sm text-[var(--danger)]">{test.error}</p>
              )}
              {test.responseBody && (
                <div className="mt-3">
                  <p className="mb-2 text-xs font-medium text-[var(--muted-foreground)]">Response Body:</p>
                  <JsonBlock value={test.responseBody} maxHeight="max-h-48" />
                </div>
              )}
            </div>
          )}

          {testing && (
            <div className="mt-4 flex items-center gap-3 text-sm text-[var(--muted-foreground)]">
              <RefreshCw className="size-4 animate-spin" />
              Sending test request to {url}...
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-4">
            <p className="text-sm text-[var(--danger)]">{error}</p>
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          <Link href="/dashboard/jobs">
            <Button type="button" variant="ghost" disabled={saving}>
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={saving || !tenantId || urlError !== ""}>
            {saving ? "Submitting..." : "Submit Job"}
          </Button>
        </div>
      </form>
    </div>
  )
}
