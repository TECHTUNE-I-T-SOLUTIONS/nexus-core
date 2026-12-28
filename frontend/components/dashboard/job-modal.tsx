"use client"

import { FormEvent, useState } from "react"
import { FlaskConical, RefreshCw } from "lucide-react"
import toast from "react-hot-toast"
import { Modal } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"
import { Field, Input, Select, Textarea } from "@/components/ui/field"
import { JsonBlock } from "@/components/dashboard/shared"
import { createJob, testJobRequest, type TestJobResult } from "@/lib/api-client"

const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"]

export function JobModal({ isOpen, onClose, onSuccess, tenantId }: { isOpen: boolean; onClose: () => void; onSuccess: () => void; tenantId: string }) {
  const [jobType, setJobType] = useState("http-request")
  const [method, setMethod] = useState("POST")
  const [url, setUrl] = useState("")
  const [headers, setHeaders] = useState('{\n  "Content-Type": "application/json"\n}')
  const [body, setBody] = useState("{}")
  const [payload, setPayload] = useState("{}")
  const [priority, setPriority] = useState(5)
  const [maxAttempts, setMaxAttempts] = useState(3)
  const [timeoutSeconds, setTimeoutSeconds] = useState(30)
  const [scheduledAt, setScheduledAt] = useState("")
  const [test, setTest] = useState<TestJobResult | null>(null)
  const [testing, setTesting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const buildPayload = () => {
    if (jobType === "sample-job") return JSON.parse(payload || "{}")
    if (!url.trim()) throw new Error("Enter the request URL")
    if (!/^https?:\/\//i.test(url.trim())) throw new Error("URL must start with http:// or https://")
    const parsedHeaders = JSON.parse(headers || "{}")
    if (parsedHeaders === null || Array.isArray(parsedHeaders) || typeof parsedHeaders !== "object") throw new Error("Headers must be a JSON object")
    return { url: url.trim(), method, headers: parsedHeaders, body: method === "GET" || method === "HEAD" ? "" : body }
  }

  const runTest = async () => {
    setTesting(true); setError(""); setTest(null)
    try {
      if (!tenantId) throw new Error("Select a workspace first")
      setTest(await testJobRequest({ tenantId, jobType, payload: buildPayload(), priority, timeoutSeconds }))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Test request failed")
    } finally { setTesting(false) }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(""); setSaving(true)
    try {
      if (!tenantId) throw new Error("Select a workspace before submitting")
      await createJob({
        tenantId, jobType, payload: buildPayload(), priority, maxAttempts, timeoutSeconds,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
      })
      toast.success("Job submitted")
      onSuccess(); onClose()
      setUrl(""); setTest(null)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to submit job"
      setError(message); toast.error(message)
    } finally { setSaving(false) }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" title="Submit a job" description="Runs once through the worker pool."
      footer={<>
        <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button type="submit" form="job-form" disabled={saving || !tenantId}>{saving ? "Submitting…" : "Submit job"}</Button>
      </>}>
      <form id="job-form" onSubmit={submit} className="space-y-4">
        <Field label="Job type" required>
          <Select value={jobType} onChange={event => setJobType(event.target.value)}>
            <option value="http-request">HTTP request</option>
            <option value="sample-job">Sample job (demo)</option>
          </Select>
        </Field>
        {jobType === "http-request" ? (
          <>
            <div className="grid gap-3 sm:grid-cols-[110px_1fr]">
              <Field label="Method"><Select value={method} onChange={event => setMethod(event.target.value)}>{methods.map(item => <option key={item}>{item}</option>)}</Select></Field>
              <Field label="URL" required><Input value={url} onChange={event => setUrl(event.target.value)} placeholder="https://api.example.com/hook" /></Field>
            </div>
            <Field label="Headers" hint="JSON object"><Textarea rows={3} value={headers} onChange={event => setHeaders(event.target.value)} /></Field>
            {method !== "GET" && method !== "HEAD" && <Field label="Request body"><Textarea rows={4} value={body} onChange={event => setBody(event.target.value)} /></Field>}
          </>
        ) : (
          <Field label="Payload" hint="JSON object" required><Textarea rows={5} value={payload} onChange={event => setPayload(event.target.value)} /></Field>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Priority" hint="0–10"><Input type="number" min={0} max={10} value={priority} onChange={event => setPriority(Number(event.target.value))} /></Field>
          <Field label="Max attempts"><Input type="number" min={1} max={20} value={maxAttempts} onChange={event => setMaxAttempts(Number(event.target.value))} /></Field>
          <Field label="Timeout" hint="seconds"><Input type="number" min={1} max={86400} value={timeoutSeconds} onChange={event => setTimeoutSeconds(Number(event.target.value))} /></Field>
          <Field label="Run at" hint="optional"><Input type="datetime-local" value={scheduledAt} onChange={event => setScheduledAt(event.target.value)} /></Field>
        </div>
        <div className="space-y-2 rounded-xl border border-[var(--border)] p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-[var(--foreground)]">Test request</p>
            <Button type="button" variant="outline" size="sm" onClick={runTest} disabled={testing || !tenantId}>
              {testing ? <RefreshCw className="size-3.5 animate-spin" /> : <FlaskConical className="size-3.5" />} {testing ? "Sending…" : "Send test"}
            </Button>
          </div>
          {test && (
            <div className={`rounded-lg border p-3 ${test.accepted ? "border-[var(--success)]/40" : "border-[var(--danger)]/40"}`}>
              <p className="text-sm font-medium text-[var(--foreground)]">{test.accepted ? `Succeeded (${test.status})` : `Failed${test.status ? ` (${test.status})` : ""}`} · {test.durationMs} ms</p>
              {test.error && <p className="mt-1 text-xs text-[var(--danger)]">{test.error}</p>}
              {test.responseBody && <JsonBlock value={test.responseBody} maxHeight="max-h-40" />}
            </div>
          )}
        </div>
        {error && <p role="alert" className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
      </form>
    </Modal>
  )
}
