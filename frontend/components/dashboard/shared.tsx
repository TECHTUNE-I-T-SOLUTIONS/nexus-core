"use client"

import { ReactNode } from "react"
import { Badge } from "@/components/ui"
import { cn } from "@/lib/utils"

type Tone = "neutral" | "success" | "warning" | "danger" | "info"

const jobTones: Record<string, Tone> = {
  SUCCEEDED: "success",
  RUNNING: "info",
  QUEUED: "info",
  PENDING: "neutral",
  SCHEDULED: "neutral",
  RETRY_WAIT: "warning",
  FAILED: "danger",
  DEAD_LETTERED: "danger",
  CANCELLED: "neutral",
}

export function JobStatusBadge({ status }: { status: string }) {
  return <Badge tone={jobTones[status] ?? "neutral"}>{status.replaceAll("_", " ")}</Badge>
}

const deliveryTones: Record<string, Tone> = {
  DELIVERED: "success", SUCCESS: "success", PENDING: "info", RETRYING: "warning", FAILED: "danger", DEAD_LETTER: "danger", DEAD_LETTERED: "danger",
}

export function DeliveryStatusBadge({ status }: { status?: string }) {
  if (!status) return <Badge>UNKNOWN</Badge>
  return <Badge tone={deliveryTones[status.toUpperCase()] ?? "neutral"}>{status.replaceAll("_", " ")}</Badge>
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--primary)]">Operations</p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[var(--foreground)] md:text-[28px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--muted-foreground)]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Toolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3", className)}>{children}</div>
}

export function Stat({ label, value, detail, icon, tone = "info" }: { label: string; value: string; detail?: string; icon: ReactNode; tone?: Tone }) {
  const iconTone: Record<Tone, string> = {
    neutral: "bg-[var(--muted)] text-[var(--muted-foreground)]",
    success: "bg-[var(--success)]/10 text-[var(--success)]",
    warning: "bg-[var(--warning)]/10 text-[var(--warning)]",
    danger: "bg-[var(--danger)]/10 text-[var(--danger)]",
    info: "bg-[var(--primary)]/10 text-[var(--primary)]",
  }
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[0_1px_2px_#1018280d]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--muted-foreground)]">{label}</p>
          <p className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[var(--foreground)]">{value}</p>
          {detail && <p className="mt-1 truncate text-[11px] text-[var(--muted-foreground)]">{detail}</p>}
        </div>
        <div className={cn("grid size-9 shrink-0 place-items-center rounded-lg", iconTone[tone])}>{icon}</div>
      </div>
    </div>
  )
}

export function formatDate(value?: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
}

export function relativeTime(value?: string | null) {
  if (!value) return "—"
  const diff = new Date(value).getTime() - Date.now()
  const abs = Math.abs(diff)
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [["day", 864e5], ["hour", 36e5], ["minute", 6e4], ["second", 1e3]]
  const format = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" })
  for (const [unit, ms] of units) {
    if (abs >= ms || unit === "second") return format.format(Math.round(diff / ms), unit)
  }
  return "—"
}

export function shortId(id?: string) {
  return id ? id.slice(0, 8) : "—"
}

export function JsonBlock({ value, maxHeight = "max-h-64" }: { value: unknown; maxHeight?: string }) {
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2)
  return <pre className={cn("overflow-auto rounded-lg border border-[var(--border)] bg-[var(--muted)] p-3 font-mono text-[11px] leading-5 whitespace-pre-wrap break-all text-[var(--foreground)]", maxHeight)}>{text || "—"}</pre>
}
