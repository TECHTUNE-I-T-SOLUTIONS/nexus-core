"use client"

import { FormEvent, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowLeft, CheckCircle2, Copy, FlaskConical, RefreshCw, XCircle, Clock, Zap, Calendar, Info, Plus, Trash2, Settings, Bell, ToggleLeft, ToggleRight } from "lucide-react"
import toast from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { Field, Input, Select, Textarea } from "@/components/ui/field"
import { JsonBlock } from "@/components/dashboard/shared"
import { createSchedule, testJobRequest, type TestJobResult } from "@/lib/api-client"
import { useWorkspace } from "@/components/dashboard/workspace-context"

const timezones = ["UTC", "Africa/Lagos", "Africa/Nairobi", "Africa/Cairo", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Sao_Paulo", "Europe/London", "Europe/Paris", "Europe/Berlin", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney"]

const presets = [
  { id: "every-5m", label: "Every 5 minutes", cron: "*/5 * * * *", icon: Clock },
  { id: "every-15m", label: "Every 15 minutes", cron: "*/15 * * * *", icon: Clock },
  { id: "hourly", label: "Hourly", cron: "0 * * * *", icon: Clock },
  { id: "daily-9", label: "Daily at 09:00", cron: "0 9 * * *", icon: Calendar },
  { id: "weekdays-9", label: "Weekdays at 09:00", cron: "0 9 * * 1-5", icon: Calendar },
  { id: "weekly-mon", label: "Weekly on Monday", cron: "0 9 * * 1", icon: Calendar },
  { id: "monthly-1", label: "Monthly on the 1st", cron: "0 9 1 * *", icon: Calendar },
] as const

const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"]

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

function buildCustomCron(
  daysOfMonth: number[],
  daysOfWeek: number[],
  months: number[],
  hours: number[],
  minutes: number[]
): string {
  const minutePart = minutes.length > 0 ? minutes.join(",") : "*"
  const hourPart = hours.length > 0 ? hours.join(",") : "*"
  const dayOfMonthPart = daysOfMonth.length > 0 ? daysOfMonth.join(",") : "*"
  const monthPart = months.length > 0 ? months.join(",") : "*"
  const dayOfWeekPart = daysOfWeek.length > 0 ? daysOfWeek.join(",") : "*"
  return `${minutePart} ${hourPart} ${dayOfMonthPart} ${monthPart} ${dayOfWeekPart}`
}

export default function CreateSchedulePage() {
  const { tenantId } = useWorkspace()
  const [title, setTitle] = useState("")
  const [preset, setPreset] = useState("hourly")
  const [cron, setCron] = useState("0 * * * *")
  const [timezone, setTimezone] = useState("UTC")
  const [method, setMethod] = useState("POST")
  const [url, setUrl] = useState("")
  const [headers, setHeaders] = useState<{ key: string; value: string }[]>([{ key: "Content-Type", value: "application/json" }])
  const [query, setQuery] = useState("{}")
  const [body, setBody] = useState("{}")
  const [payload, setPayload] = useState("{}")
  const [priority, setPriority] = useState(5)
  const [maxAttempts, setMaxAttempts] = useState(3)
  const [timeoutSeconds, setTimeoutSeconds] = useState(30)
  const [enabled, setEnabled] = useState(true)
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = useState(false)
  const [expiresAt, setExpiresAt] = useState("")
  const [test, setTest] = useState<TestJobResult | null>(null)
  const [testing, setTesting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [urlError, setUrlError] = useState("")
  const [activeTab, setActiveTab] = useState<"common" | "schedule" | "advanced">("common")
  const [customMode, setCustomMode] = useState(false)
  const [customDaysOfMonth, setCustomDaysOfMonth] = useState<number[]>([])
  const [customDaysOfWeek, setCustomDaysOfWeek] = useState<number[]>([])
  const [customMonths, setCustomMonths] = useState<number[]>([])
  const [customHours, setCustomHours] = useState<number[]>([])
  const [customMinutes, setCustomMinutes] = useState<number[]>([])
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
    if (!url.trim()) throw new Error("Enter the request URL")
    if (!/^https?:\/\//i.test(url.trim())) throw new Error("URL must start with http:// or https://")
    const headersObj: Record<string, string> = {}
    headers.forEach(h => {
      if (h.key.trim()) headersObj[h.key.trim()] = h.value
    })
    
    if (authEnabled && authUsername && authPassword) {
      const credentials = btoa(`${authUsername}:${authPassword}`)
      headersObj["Authorization"] = `Basic ${credentials}`
    }
    
    const parsedQuery = parseObject(query, "Query params")
    return {
      url: withQuery(url.trim(), parsedQuery),
      method,
      headers: headersObj,
      body: method === "GET" || method === "HEAD" ? "" : body,
    }
  }

  const runTest = async () => {
    setTesting(true); setError(""); setTest(null)
    try {
      if (!tenantId) throw new Error("Select a workspace first")
      const result = await testJobRequest({ tenantId, jobType: "http-request", payload: buildPayload(), priority, timeoutSeconds })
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
      if (!tenantId) throw new Error("Select a workspace before saving")
      if (!nextRuns.length) throw new Error("The cron expression is not valid for this timezone")
      await createSchedule({
        tenantId, jobType: "http-request", title: title || undefined, cronExpression: cron.trim(), timezone, payload: buildPayload(),
        jobPriority: priority, jobMaxAttempts: maxAttempts, jobTimeoutSeconds: timeoutSeconds,
        emailNotificationsEnabled,
      })
      toast.success("Schedule created successfully")
      window.location.href = "/dashboard/schedules"
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save schedule"
      setError(message); toast.error(message)
    } finally { setSaving(false) }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/dashboard/schedules" className="rounded-lg border border-[var(--border)] p-2 hover:bg-[var(--muted)]">
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--foreground)]">Create Schedule</h1>
          <p className="text-sm text-[var(--muted-foreground)]">Set up recurring jobs with cron expressions</p>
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
              
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Title (optional)">
                  <Input 
                    value={title} 
                    onChange={e => setTitle(e.target.value)} 
                    placeholder="Descriptive name"
                  />
                </Field>
                <Field label="Timezone" required hint="cron clock">
                  <Select value={timezone} onChange={event => setTimezone(event.target.value)}>
                    {timezones.map(zone => <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>)}
                  </Select>
                </Field>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-[140px_1fr]">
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

              <Field label="Query params" hint="JSON object" className="mt-4">
                <Textarea rows={3} value={query} onChange={event => setQuery(event.target.value)} placeholder={'{ "page": "1" }'} />
              </Field>

              {method !== "GET" && method !== "HEAD" && (
                <Field label="Request body" className="mt-4">
                  <Textarea rows={5} value={body} onChange={event => setBody(event.target.value)} />
                </Field>
              )}
            </div>

            <div className="flex items-center gap-4 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="size-4 rounded border-[var(--border)]"
                />
                <span className="text-sm text-[var(--foreground)]">Enable schedule</span>
              </label>
            </div>
          </div>
        )}

        {/* Schedule Tab */}
        {activeTab === "schedule" && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
            <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">Execution Schedule</h2>
            
            <div className="mb-6">
              <label className="mb-3 block text-sm font-medium text-[var(--foreground)]">Schedule Type</label>
              <div className="flex gap-4 mb-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={!customMode}
                    onChange={() => setCustomMode(false)}
                    className="size-4"
                  />
                  <span className="text-sm">Preset</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={customMode}
                    onChange={() => setCustomMode(true)}
                    className="size-4"
                  />
                  <span className="text-sm">Custom</span>
                </label>
              </div>
              
              {!customMode && (
                <div className="flex flex-wrap gap-2">
                  {presets.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => { setPreset(item.id); setCron(item.cron) }}
                      className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition ${
                        preset === item.id 
                          ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]" 
                          : "border-[var(--border)] text-[var(--muted-foreground)] hover:bg-[var(--muted)]"
                      }`}
                    >
                      <item.icon className="size-4" />
                      {item.label}
                    </button>
                  ))}
                </div>
              )}

              {customMode && (
                <div className="space-y-4 rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 p-4">
                  <div className="grid gap-4 lg:grid-cols-5">
                    <div>
                      <label className="mb-2 block text-xs font-medium text-[var(--foreground)]">Days of Month</label>
                      <div className="h-32 overflow-y-auto rounded border border-[var(--border)] bg-[var(--card)] p-2">
                        <div className="grid grid-cols-4 gap-1">
                          {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                            <button
                              key={day}
                              type="button"
                              onClick={() => {
                                setCustomDaysOfMonth(prev =>
                                  prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
                                )
                                setCron(buildCustomCron(
                                  customDaysOfMonth.includes(day) ? customDaysOfMonth.filter(d => d !== day) : [...customDaysOfMonth, day],
                                  customDaysOfWeek,
                                  customMonths,
                                  customHours,
                                  customMinutes
                                ))
                              }}
                              className={`size-6 rounded text-xs ${
                                customDaysOfMonth.includes(day)
                                  ? "bg-[var(--primary)] text-white"
                                  : "hover:bg-[var(--muted)]"
                              }`}
                            >
                              {day}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-medium text-[var(--foreground)]">Days of Week</label>
                      <div className="h-32 overflow-y-auto rounded border border-[var(--border)] bg-[var(--card)] p-2">
                        <div className="grid grid-cols-1 gap-1">
                          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, index) => (
                            <button
                              key={day}
                              type="button"
                              onClick={() => {
                                setCustomDaysOfWeek(prev =>
                                  prev.includes(index) ? prev.filter(d => d !== index) : [...prev, index]
                                )
                                setCron(buildCustomCron(
                                  customDaysOfMonth,
                                  customDaysOfWeek.includes(index) ? customDaysOfWeek.filter(d => d !== index) : [...customDaysOfWeek, index],
                                  customMonths,
                                  customHours,
                                  customMinutes
                                ))
                              }}
                              className={`w-full rounded px-2 py-1 text-xs ${
                                customDaysOfWeek.includes(index)
                                  ? "bg-[var(--primary)] text-white"
                                  : "hover:bg-[var(--muted)]"
                              }`}
                            >
                              {day}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-medium text-[var(--foreground)]">Months</label>
                      <div className="h-32 overflow-y-auto rounded border border-[var(--border)] bg-[var(--card)] p-2">
                        <div className="grid grid-cols-2 gap-1">
                          {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((month, index) => (
                            <button
                              key={month}
                              type="button"
                              onClick={() => {
                                setCustomMonths(prev =>
                                  prev.includes(index + 1) ? prev.filter(m => m !== index + 1) : [...prev, index + 1]
                                )
                                setCron(buildCustomCron(
                                  customDaysOfMonth,
                                  customDaysOfWeek,
                                  customMonths.includes(index + 1) ? customMonths.filter(m => m !== index + 1) : [...customMonths, index + 1],
                                  customHours,
                                  customMinutes
                                ))
                              }}
                              className={`rounded px-2 py-1 text-xs ${
                                customMonths.includes(index + 1)
                                  ? "bg-[var(--primary)] text-white"
                                  : "hover:bg-[var(--muted)]"
                              }`}
                            >
                              {month}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-medium text-[var(--foreground)]">Hours</label>
                      <div className="h-32 overflow-y-auto rounded border border-[var(--border)] bg-[var(--card)] p-2">
                        <div className="grid grid-cols-4 gap-1">
                          {Array.from({ length: 24 }, (_, i) => i).map(hour => (
                            <button
                              key={hour}
                              type="button"
                              onClick={() => {
                                setCustomHours(prev =>
                                  prev.includes(hour) ? prev.filter(h => h !== hour) : [...prev, hour]
                                )
                                setCron(buildCustomCron(
                                  customDaysOfMonth,
                                  customDaysOfWeek,
                                  customMonths,
                                  customHours.includes(hour) ? customHours.filter(h => h !== hour) : [...customHours, hour],
                                  customMinutes
                                ))
                              }}
                              className={`size-6 rounded text-xs ${
                                customHours.includes(hour)
                                  ? "bg-[var(--primary)] text-white"
                                  : "hover:bg-[var(--muted)]"
                              }`}
                            >
                              {hour}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-medium text-[var(--foreground)]">Minutes</label>
                      <div className="h-32 overflow-y-auto rounded border border-[var(--border)] bg-[var(--card)] p-2">
                        <div className="grid grid-cols-6 gap-1">
                          {Array.from({ length: 60 }, (_, i) => i).map(minute => (
                            <button
                              key={minute}
                              type="button"
                              onClick={() => {
                                setCustomMinutes(prev =>
                                  prev.includes(minute) ? prev.filter(m => m !== minute) : [...prev, minute]
                                )
                                setCron(buildCustomCron(
                                  customDaysOfMonth,
                                  customDaysOfWeek,
                                  customMonths,
                                  customHours,
                                  customMinutes.includes(minute) ? customMinutes.filter(m => m !== minute) : [...customMinutes, minute]
                                ))
                              }}
                              className={`size-6 rounded text-xs ${
                                customMinutes.includes(minute)
                                  ? "bg-[var(--primary)] text-white"
                                  : "hover:bg-[var(--muted)]"
                              }`}
                            >
                              {minute}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
              <div>
                <Field label="Cron expression" required hint="minute hour day month weekday">
                  <div className="flex gap-2">
                    <Input 
                      value={cron} 
                      onChange={(e) => { setCron(e.target.value); setPreset("custom") }} 
                      placeholder="0 9 * * 1-5" 
                      className="font-mono" 
                    />
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon" 
                      aria-label="Copy cron expression" 
                      onClick={() => { void navigator.clipboard.writeText(cron); toast.success("Copied") }}
                    >
                      <Copy className="size-4" />
                    </Button>
                  </div>
                </Field>
              </div>
              <aside className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/40 p-4">
                <div className="flex items-center gap-2">
                  <Clock className="size-4 text-[var(--primary)]" />
                  <p className="text-sm font-semibold text-[var(--foreground)]">Next Runs</p>
                </div>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">in {timezone.replaceAll("_", " ")}</p>
                {nextRuns.length ? (
                  <ol className="mt-3 space-y-2">
                    {nextRuns.map((run, index) => (
                      <li key={run.toISOString()} className="flex gap-2 text-sm text-[var(--foreground)]">
                        <span className="text-[var(--primary)]">{index + 1}.</span>
                        <time dateTime={run.toISOString()}>
                          {new Intl.DateTimeFormat(undefined, { 
                            timeZone: timezone, 
                            weekday: "short", 
                            month: "short", 
                            day: "numeric", 
                            hour: "numeric", 
                            minute: "2-digit" 
                          }).format(run)}
                        </time>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="mt-3 flex items-center gap-2 text-xs text-[var(--warning)]">
                    <Info className="size-3" />
                    No upcoming run. Check the expression.
                  </div>
                )}
              </aside>
            </div>

            <Field label="Schedule expires" hint="Optional: When should this schedule stop running?" className="mt-4">
              <Input type="datetime-local" value={expiresAt} onChange={event => setExpiresAt(event.target.value)} />
            </Field>
          </div>
        )}

        {/* Advanced Tab */}
        {activeTab === "advanced" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
              <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">Execution Settings</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Priority" hint="0–10">
                  <Input type="number" min={0} max={10} value={priority} onChange={event => setPriority(Number(event.target.value))} />
                </Field>
                <Field label="Max attempts" hint="≥ 1">
                  <Input type="number" min={1} max={20} value={maxAttempts} onChange={event => setMaxAttempts(Number(event.target.value))} />
                </Field>
                <Field label="Timeout" hint="seconds">
                  <Input type="number" min={1} max={86400} value={timeoutSeconds} onChange={event => setTimeoutSeconds(Number(event.target.value))} />
                </Field>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
              <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">Notifications</h2>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={emailNotificationsEnabled}
                    onChange={(e) => setEmailNotificationsEnabled(e.target.checked)}
                    className="size-4 rounded border-[var(--border)]"
                  />
                  <span className="text-sm text-[var(--foreground)]">Email notifications</span>
                </label>
                <p className="text-xs text-[var(--muted-foreground)]">Receive email when this schedule executes</p>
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
              <p className="text-sm text-[var(--muted-foreground)]">Send a test request before creating the schedule</p>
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
          <Link href="/dashboard/schedules">
            <Button type="button" variant="ghost" disabled={saving}>
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={saving || !tenantId || !nextRuns.length || urlError !== ""}>
            {saving ? "Creating..." : "Create Schedule"}
          </Button>
        </div>
      </form>
    </div>
  )
}
