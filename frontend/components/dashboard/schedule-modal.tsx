"use client"

import { FormEvent, useEffect, useMemo, useState } from "react"
import { Copy, FlaskConical, RefreshCw } from "lucide-react"
import toast from "react-hot-toast"
import { Modal } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"
import { Field, Input, Select, Textarea } from "@/components/ui/field"
import { JsonBlock } from "@/components/dashboard/shared"
import { createSchedule, testJobRequest, updateSchedule, type Schedule, type TestJobResult } from "@/lib/api-client"

interface ScheduleModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  tenantId: string
  schedule?: Schedule | null
}

const timezones = ["UTC", "Africa/Lagos", "Africa/Nairobi", "Africa/Cairo", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Sao_Paulo", "Europe/London", "Europe/Paris", "Europe/Berlin", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney"]

const presets = [
  { id: "every-5m", label: "Every 5 minutes", cron: "*/5 * * * *" },
  { id: "every-15m", label: "Every 15 minutes", cron: "*/15 * * * *" },
  { id: "hourly", label: "Hourly", cron: "0 * * * *" },
  { id: "daily-9", label: "Daily at 09:00", cron: "0 9 * * *" },
  { id: "weekdays-9", label: "Weekdays at 09:00", cron: "0 9 * * 1-5" },
  { id: "weekly-mon", label: "Weekly on Monday", cron: "0 9 * * 1" },
  { id: "monthly-1", label: "Monthly on the 1st", cron: "0 9 1 * *" },
] as const

const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"]
const jobTypes = [{ value: "http-request", label: "HTTP request" }, { value: "sample-job", label: "Sample job (demo)" }]

function parseObject(text: string, label: string): Record<string, string> {
  const parsed = JSON.parse(text || "{}")
  if (parsed === null || Array.isArray(parsed) || typeof parsed !== "object") throw new Error(`${label} must be a JSON object`)
  for (const [key, value] of Object.entries(parsed)) if (typeof value !== "string") throw new Error(`${label}.${key} must be text`)
  return parsed as Record<string, string>
}

function withQuery(url: string, query: Record<string, string>) {
  const entries = Object.entries(query).filter(([key]) => key.trim())
  if (!entries.length) return url
  const target = url.includes("?") ? url + "&" : url + "?"
  return target + entries.map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join("&")
}

export function ScheduleModal({ isOpen, onClose, onSuccess, tenantId, schedule }: ScheduleModalProps) {
  const editing = Boolean(schedule)
  const [jobType, setJobType] = useState("http-request")
  const [preset, setPreset] = useState("hourly")
  const [cron, setCron] = useState("0 * * * *")
  const [timezone, setTimezone] = useState("UTC")
  const [method, setMethod] = useState("POST")
  const [url, setUrl] = useState("")
  const [headers, setHeaders] = useState('{\n  "Content-Type": "application/json"\n}')
  const [query, setQuery] = useState("{}")
  const [body, setBody] = useState("{}")
  const [payload, setPayload] = useState("{}")
  const [priority, setPriority] = useState(5)
  const [maxAttempts, setMaxAttempts] = useState(3)
  const [timeoutSeconds, setTimeoutSeconds] = useState(30)
  const [test, setTest] = useState<TestJobResult | null>(null)
  const [testing, setTesting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!isOpen) return
    setError(""); setTest(null)
    if (schedule) {
      setJobType(schedule.jobType)
      setCron(schedule.cronExpression)
      setPreset(presets.find(item => item.cron === schedule.cronExpression)?.id ?? "custom")
      setTimezone(schedule.timezone || "UTC")
      setPriority(schedule.jobPriority ?? 5)
      setMaxAttempts(schedule.jobMaxAttempts ?? 3)
      setTimeoutSeconds(schedule.jobTimeoutSeconds ?? 30)
      setMethod("POST"); setUrl(""); setBody("{}"); setHeaders("{}"); setQuery("{}"); setPayload("{}")
    } else {
      setJobType("http-request"); setPreset("hourly"); setCron("0 * * * *"); setTimezone("UTC")
      setMethod("POST"); setUrl(""); setBody("{}"); setHeaders('{\n  "Content-Type": "application/json"\n}')
      setQuery("{}"); setPayload("{}"); setPriority(5); setMaxAttempts(3); setTimeoutSeconds(30)
    }
  }, [isOpen, schedule])

  const nextRuns = useMemo(() => {
    const fields = cron.trim().split(/\s+/)
    if (fields.length !== 5 || !/^[0-9,*/ -]+$/.test(cron)) return []
    const [minuteField, hourField, dayField, monthField, weekdayField] = fields
    const matches = (field: string, value: number) =>
      field === "*" ||
      (field.startsWith("*/") && Number(field.slice(2)) > 0 && value % Number(field.slice(2)) === 0) ||
      field.split(",").some(part => part.includes("-")
        ? value >= Number(part.split("-")[0]) && value <= Number(part.split("-")[1])
        : Number(part) === value)
    let cursor = new Date(Date.now() + 60_000)
    cursor.setSeconds(0, 0)
    const formatter = new Intl.DateTimeFormat("en-US", { timeZone: timezone, minute: "numeric", hour: "numeric", day: "numeric", month: "numeric", weekday: "short", hourCycle: "h23" })
    const runs: Date[] = []
    for (let i = 0; i < 525600 && runs.length < 5; i++, cursor = new Date(cursor.getTime() + 60_000)) {
      const parts = Object.fromEntries(formatter.formatToParts(cursor).map(part => [part.type, part.value]))
      const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday)
      if (matches(minuteField, Number(parts.minute)) && matches(hourField, Number(parts.hour)) && matches(dayField, Number(parts.day)) && matches(monthField, Number(parts.month)) && matches(weekdayField, weekday)) runs.push(new Date(cursor))
    }
    return runs
  }, [cron, timezone])

  const buildPayload = () => {
    if (jobType === "sample-job") return JSON.parse(payload || "{}")
    if (!url.trim()) throw new Error("Enter the request URL")
    if (!/^https?:\/\//i.test(url.trim())) throw new Error("URL must start with http:// or https://")
    const parsedHeaders = parseObject(headers, "Headers")
    const parsedQuery = parseObject(query, "Query params")
    return {
      url: withQuery(url.trim(), parsedQuery),
      method,
      headers: parsedHeaders,
      body: method === "GET" || method === "HEAD" ? "" : body,
    }
  }

  const runTest = async () => {
    setTesting(true); setError(""); setTest(null)
    try {
      if (!tenantId) throw new Error("Select a workspace first")
      const result = await testJobRequest({ tenantId, jobType, payload: buildPayload(), priority, timeoutSeconds })
      setTest(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Test request failed")
    } finally { setTesting(false) }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(""); setSaving(true)
    try {
      if (!tenantId) throw new Error("Select a workspace before saving")
      if (!nextRuns.length) throw new Error("The cron expression is not valid for this timezone")
      const data = {
        tenantId, jobType, cronExpression: cron.trim(), timezone, payload: buildPayload(),
        jobPriority: priority, jobMaxAttempts: maxAttempts, jobTimeoutSeconds: timeoutSeconds,
      }
      if (editing && schedule) await updateSchedule(schedule.id, data)
      else await createSchedule(data)
      toast.success(editing ? "Schedule updated" : "Schedule created")
      onSuccess(); onClose()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save schedule"
      setError(message); toast.error(message)
    } finally { setSaving(false) }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" title={editing ? "Edit schedule" : "Create schedule"}
      description="Recurring HTTP work, evaluated in the timezone you choose."
      footer={<>
        <Button variant="ghost" type="button" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button type="submit" form="schedule-form" disabled={saving || !tenantId || !nextRuns.length}>
          {saving ? "Saving…" : editing ? "Save changes" : "Create schedule"}
        </Button>
      </>}>
      <form id="schedule-form" onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Job type" required>
            <Select value={jobType} onChange={event => setJobType(event.target.value)}>
              {jobTypes.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </Select>
          </Field>
          <Field label="Timezone" required hint="cron clock">
            <Select value={timezone} onChange={event => setTimezone(event.target.value)}>
              {timezones.map(zone => <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>)}
            </Select>
          </Field>
        </div>

        <section className="rounded-xl border border-[var(--border)] p-4">
          <h3 className="font-display text-base font-semibold text-[var(--foreground)]">Schedule</h3>
          <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_260px]">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {presets.map(item => (
                  <button key={item.id} type="button" onClick={() => { setPreset(item.id); setCron(item.cron) }}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${preset === item.id ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]" : "border-[var(--border)] text-[var(--muted-foreground)] hover:bg-[var(--muted)]"}`}>
                    {item.label}
                  </button>
                ))}
              </div>
              <Field label="Cron expression" required hint="minute hour day month weekday">
                <div className="flex gap-2">
                  <Input value={cron} onChange={event => { setCron(event.target.value); setPreset("custom") }} placeholder="0 9 * * 1-5" className="font-mono" />
                  <Button type="button" variant="outline" size="icon" aria-label="Copy cron expression" onClick={() => { void navigator.clipboard.writeText(cron); toast.success("Copied") }}><Copy className="size-4" /></Button>
                </div>
              </Field>
            </div>
            <aside className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/40 p-3">
              <p className="text-xs font-semibold text-[var(--foreground)]">Next runs</p>
              <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">in {timezone.replaceAll("_", " ")}</p>
              {nextRuns.length ? (
                <ol className="mt-2 space-y-1.5">
                  {nextRuns.map((run, index) => (
                    <li key={run.toISOString()} className="flex gap-2 text-xs text-[var(--foreground)]">
                      <span className="text-[var(--primary)]">{index + 1}.</span>
                      <time dateTime={run.toISOString()}>{new Intl.DateTimeFormat(undefined, { timeZone: timezone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(run)}</time>
                    </li>
                  ))}
                </ol>
              ) : <p className="mt-2 text-xs text-[var(--warning)]">No upcoming run. Check the expression.</p>}
            </aside>
          </div>
        </section>

        {jobType === "http-request" ? (
          <section className="space-y-3 rounded-xl border border-[var(--border)] p-4">
            <h3 className="font-display text-base font-semibold text-[var(--foreground)]">HTTP request</h3>
            <div className="grid gap-3 sm:grid-cols-[110px_1fr]">
              <Field label="Method"><Select value={method} onChange={event => setMethod(event.target.value)}>{methods.map(item => <option key={item}>{item}</option>)}</Select></Field>
              <Field label="URL" required><Input value={url} onChange={event => setUrl(event.target.value)} placeholder="https://api.example.com/hook" /></Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Headers" hint="JSON object"><Textarea rows={4} value={headers} onChange={event => setHeaders(event.target.value)} /></Field>
              <Field label="Query params" hint="JSON object"><Textarea rows={4} value={query} onChange={event => setQuery(event.target.value)} placeholder={'{ "page": "1" }'} /></Field>
            </div>
            {method !== "GET" && method !== "HEAD" && (
              <Field label="Request body"><Textarea rows={5} value={body} onChange={event => setBody(event.target.value)} /></Field>
            )}
          </section>
        ) : (
          <Field label="Payload" hint="JSON object" required><Textarea rows={6} value={payload} onChange={event => setPayload(event.target.value)} /></Field>
        )}

        <section className="grid gap-3 rounded-xl border border-[var(--border)] p-4 sm:grid-cols-3">
          <Field label="Priority" hint="0–10"><Input type="number" min={0} max={10} value={priority} onChange={event => setPriority(Number(event.target.value))} /></Field>
          <Field label="Max attempts" hint="≥ 1"><Input type="number" min={1} max={20} value={maxAttempts} onChange={event => setMaxAttempts(Number(event.target.value))} /></Field>
          <Field label="Timeout" hint="seconds"><Input type="number" min={1} max={86400} value={timeoutSeconds} onChange={event => setTimeoutSeconds(Number(event.target.value))} /></Field>
        </section>

        <details className="rounded-xl border border-[var(--border)] p-4">
          <summary className="cursor-pointer text-sm font-medium text-[var(--foreground)]">Test before saving</summary>
          <p className="mt-2 text-xs text-[var(--muted-foreground)]">Sends one real request with the method, headers, query and body above. Nothing is saved.</p>
          <div className="mt-3 space-y-3">
            <Button type="button" variant="outline" size="sm" onClick={runTest} disabled={testing || !tenantId}>
              {testing ? <RefreshCw className="size-3.5 animate-spin" /> : <FlaskConical className="size-3.5" />}
              {testing ? "Sending…" : "Send test request"}
            </Button>
            {test && (
              <div className={`rounded-lg border p-3 ${test.accepted ? "border-[var(--success)]/40" : "border-[var(--danger)]/40"}`}>
                <p className="text-sm font-medium text-[var(--foreground)]">
                  {test.accepted ? `Succeeded (${test.status})` : `Failed${test.status ? ` (${test.status})` : ""}`} · {test.durationMs} ms
                </p>
                {test.error && <p className="mt-1 text-xs text-[var(--danger)]">{test.error}</p>}
                {test.responseBody && <JsonBlock value={test.responseBody} maxHeight="max-h-40" />}
              </div>
            )}
          </div>
        </details>

        {error && <p role="alert" className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
      </form>
    </Modal>
  )
}
