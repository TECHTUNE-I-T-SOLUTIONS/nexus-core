"use client"

import { FormEvent, useEffect, useState, use } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Clock, Plus, Trash2, ChevronDown, Settings, CheckCircle2, XCircle, Zap } from "lucide-react"
import toast from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { Field, Input, Select, Textarea } from "@/components/ui/field"
import { JsonBlock } from "@/components/dashboard/shared"
import { fetchSchedule, updateSchedule, type Schedule } from "@/lib/api-client"
import { useWorkspace } from "@/components/dashboard/workspace-context"

const commonTimezones = [
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "America/Chicago",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Asia/Singapore",
  "Australia/Sydney",
]

const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"]

function withQuery(url: string, entries: [string, string][]): string {
  if (entries.length === 0) return url
  const [base, query] = url.split("?")
  const target = base + (query ? `${query}&` : "?")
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

export default function EditSchedulePage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const { tenantId } = useWorkspace()
  const { id } = use(params)
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [loading, setLoading] = useState(true)
  const [title, setTitle] = useState("")
  const [method, setMethod] = useState("POST")
  const [url, setUrl] = useState("")
  const [query, setQuery] = useState("{}")
  const [cronExpression, setCronExpression] = useState("* * * * *")
  const [timezone, setTimezone] = useState("UTC")
  const [headers, setHeaders] = useState<{ key: string; value: string }[]>([{ key: "Content-Type", value: "application/json" }])
  const [body, setBody] = useState("{}")
  const [jobPriority, setJobPriority] = useState(5)
  const [jobMaxAttempts, setJobMaxAttempts] = useState(3)
  const [jobTimeoutSeconds, setJobTimeoutSeconds] = useState(30)
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = useState(false)
  const [activeTab, setActiveTab] = useState<"common" | "schedule" | "advanced">("common")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [cronError, setCronError] = useState("")
  const [nextRuns, setNextRuns] = useState<string[]>([])
  const [urlError, setUrlError] = useState("")
  const [customMode, setCustomMode] = useState(false)
  const [preset, setPreset] = useState("hourly")
  const [customDaysOfMonth, setCustomDaysOfMonth] = useState<number[]>([])
  const [customDaysOfWeek, setCustomDaysOfWeek] = useState<number[]>([])
  const [customMonths, setCustomMonths] = useState<number[]>([])
  const [customHours, setCustomHours] = useState<number[]>([])
  const [customMinutes, setCustomMinutes] = useState<number[]>([])

  const presets = [
    { id: "hourly", label: "Hourly", cron: "0 * * * *", icon: Clock },
    { id: "daily", label: "Daily", cron: "0 0 * * *", icon: Clock },
    { id: "weekly", label: "Weekly", cron: "0 0 * * 0", icon: Clock },
    { id: "monthly", label: "Monthly", cron: "0 0 1 * *", icon: Clock },
  ] as const

  useEffect(() => {
    const loadSchedule = async () => {
      try {
        const data = await fetchSchedule(id)
        setSchedule(data)
        // Prefill form from schedule data
        if (data.title) setTitle(data.title)
        setCronExpression(data.cronExpression)
        setTimezone(data.timezone)
        if (data.jobPriority != null) setJobPriority(data.jobPriority)
        if (data.jobMaxAttempts != null) setJobMaxAttempts(data.jobMaxAttempts)
        if (data.jobTimeoutSeconds != null) setJobTimeoutSeconds(data.jobTimeoutSeconds)
        if (data.emailNotificationsEnabled != null) setEmailNotificationsEnabled(data.emailNotificationsEnabled)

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
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load schedule")
        toast.error("Failed to load schedule")
      } finally {
        setLoading(false)
      }
    }
    loadSchedule()
  }, [id])

  const validateCron = (value: string) => {
    // Basic cron validation: 5 parts separated by spaces
    const parts = value.trim().split(/\s+/)
    if (parts.length !== 5) {
      setCronError("Cron expression must have 5 parts: minute hour day month weekday")
      return false
    }
    setCronError("")
    return true
  }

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

  function parseObject(text: string, label: string): Record<string, string> {
    const parsed = JSON.parse(text || "{}")
    if (parsed === null || Array.isArray(parsed) || typeof parsed !== "object") throw new Error(`${label} must be a JSON object`)
    for (const [key, value] of Object.entries(parsed)) if (typeof value !== "string") throw new Error(`${label}.${key} must be text`)
    return parsed as Record<string, string>
  }

  const buildPayload = () => {
    if (!url.trim()) throw new Error("Enter the request URL")
    if (!/^https?:\/\//i.test(url.trim())) throw new Error("URL must start with http:// or https://")
    const headersObj: Record<string, string> = {}
    headers.forEach(h => {
      if (h.key.trim()) headersObj[h.key.trim()] = h.value
    })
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
      if (!validateCron(cronExpression)) throw new Error("Invalid cron expression")
      
      await updateSchedule(id, {
        tenantId,
        jobType: "http-request",
        title: title || undefined,
        payload: buildPayload(),
        cronExpression,
        timezone,
        jobPriority,
        jobMaxAttempts,
        jobTimeoutSeconds,
        emailNotificationsEnabled,
      })
      
      toast.success("Schedule updated successfully")
      router.push("/dashboard/schedules")
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update schedule"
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

  if (error || !schedule) {
    return (
      <div className="mx-auto max-w-6xl">
        <div className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-6">
          <p className="text-sm text-[var(--danger)]">{error || "Schedule not found"}</p>
          <Link href="/dashboard/schedules" className="mt-4 inline-block">
            <Button variant="ghost">Back to Schedules</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/dashboard/schedules" className="rounded-lg border border-[var(--border)] p-2 hover:bg-[var(--muted)]">
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--foreground)]">Edit Schedule</h1>
          <p className="text-sm text-[var(--muted-foreground)]">Schedule ID: {schedule.id.slice(0, 8)}...</p>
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
              <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">Schedule Configuration</h2>
              
              <Field label="Title (optional)">
                <Input 
                  value={title} 
                  onChange={e => setTitle(e.target.value)} 
                  placeholder="Descriptive name"
                />
              </Field>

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
                          className="rounded p-2 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--danger)]"
                        >
                          <Trash2 className="size-4" />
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
          </div>
        )}

        {/* Schedule Tab */}
        {activeTab === "schedule" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
              <h2 className="mb-4 font-display text-lg font-semibold text-[var(--foreground)]">Cron Schedule</h2>
              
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
                      onClick={() => { setPreset(item.id); setCronExpression(item.cron) }}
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
                                setCronExpression(buildCustomCron(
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
                          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, idx) => (
                            <button
                              key={day}
                              type="button"
                              onClick={() => {
                                setCustomDaysOfWeek(prev =>
                                  prev.includes(idx) ? prev.filter(d => d !== idx) : [...prev, idx]
                                )
                                setCronExpression(buildCustomCron(
                                  customDaysOfMonth,
                                  customDaysOfWeek.includes(idx) ? customDaysOfWeek.filter(d => d !== idx) : [...customDaysOfWeek, idx],
                                  customMonths,
                                  customHours,
                                  customMinutes
                                ))
                              }}
                              className={`rounded px-2 py-1 text-xs ${
                                customDaysOfWeek.includes(idx)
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
                          {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((month, idx) => (
                            <button
                              key={month}
                              type="button"
                              onClick={() => {
                                setCustomMonths(prev =>
                                  prev.includes(idx + 1) ? prev.filter(m => m !== idx + 1) : [...prev, idx + 1]
                                )
                                setCronExpression(buildCustomCron(
                                  customDaysOfMonth,
                                  customDaysOfWeek,
                                  customMonths.includes(idx + 1) ? customMonths.filter(m => m !== idx + 1) : [...customMonths, idx + 1],
                                  customHours,
                                  customMinutes
                                ))
                              }}
                              className={`rounded px-2 py-1 text-xs ${
                                customMonths.includes(idx + 1)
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
                        <div className="grid grid-cols-3 gap-1">
                          {Array.from({ length: 24 }, (_, i) => i).map(hour => (
                            <button
                              key={hour}
                              type="button"
                              onClick={() => {
                                setCustomHours(prev =>
                                  prev.includes(hour) ? prev.filter(h => h !== hour) : [...prev, hour]
                                )
                                setCronExpression(buildCustomCron(
                                  customDaysOfMonth,
                                  customDaysOfWeek,
                                  customMonths,
                                  customHours.includes(hour) ? customHours.filter(h => h !== hour) : [...customHours, hour],
                                  customMinutes
                                ))
                              }}
                              className={`rounded px-2 py-1 text-xs ${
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
                        <div className="grid grid-cols-5 gap-1">
                          {Array.from({ length: 60 }, (_, i) => i).map(minute => (
                            <button
                              key={minute}
                              type="button"
                              onClick={() => {
                                setCustomMinutes(prev =>
                                  prev.includes(minute) ? prev.filter(m => m !== minute) : [...prev, minute]
                                )
                                setCronExpression(buildCustomCron(
                                  customDaysOfMonth,
                                  customDaysOfWeek,
                                  customMonths,
                                  customHours,
                                  customMinutes.includes(minute) ? customMinutes.filter(m => m !== minute) : [...customMinutes, minute]
                                ))
                              }}
                              className={`rounded px-2 py-1 text-xs ${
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

              <Field label="Cron expression" required className="mt-4">
                <Input 
                  value={cronExpression} 
                  onChange={(e) => { setCronExpression(e.target.value); validateCron(e.target.value); setPreset("custom") }} 
                  placeholder="* * * * *"
                  className={cronError ? "border-[var(--danger)]" : ""}
                />
                {cronError && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-[var(--danger)]">
                    <XCircle className="size-3" />
                    {cronError}
                  </p>
                )}
                <p className="mt-2 text-xs text-[var(--muted-foreground)]">Format: minute hour day month weekday (e.g., "0 9 * * 1-5" for weekdays at 9 AM)</p>
              </Field>

              <Field label="Timezone" required>
                <Select value={timezone} onChange={event => setTimezone(event.target.value)}>
                  {commonTimezones.map(tz => <option key={tz} value={tz}>{tz}</option>)}
                </Select>
              </Field>

              <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 p-4">
                <p className="text-sm font-medium text-[var(--foreground)] mb-2">Next runs preview</p>
                <p className="text-xs text-[var(--muted-foreground)]">Based on current schedule settings</p>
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
                <Field label="Priority" hint="0–10">
                  <Input type="number" min={0} max={10} value={jobPriority} onChange={event => setJobPriority(Number(event.target.value))} />
                </Field>
                <Field label="Max attempts" hint="≥ 1">
                  <Input type="number" min={1} max={20} value={jobMaxAttempts} onChange={event => setJobMaxAttempts(Number(event.target.value))} />
                </Field>
                <Field label="Timeout" hint="seconds">
                  <Input type="number" min={1} max={86400} value={jobTimeoutSeconds} onChange={event => setJobTimeoutSeconds(Number(event.target.value))} />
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
                  checked={false}
                  disabled
                  className="size-4"
                />
                <label htmlFor="auth-enabled" className="text-sm font-medium text-[var(--muted-foreground)]">
                  Requires HTTP authentication (disabled for edit)
                </label>
              </div>
              <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                HTTP authentication can only be configured when creating a new schedule.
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
          <Link href="/dashboard/schedules">
            <Button type="button" variant="ghost" disabled={saving}>
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={saving || !tenantId || cronError !== ""}>
            {saving ? "Updating..." : "Update Schedule"}
          </Button>
        </div>
      </form>
    </div>
  )
}
