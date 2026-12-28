"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  AlertTriangle, Building2, ChevronDown, Clock3, Gauge, KeyRound, ListChecks,
  Menu, Settings2, Webhook, X,
} from "lucide-react"
import { WorkspaceProvider, useWorkspace } from "@/components/dashboard/workspace-context"
import { OverviewPage } from "@/components/dashboard/overview"
import { JobsPage } from "@/components/dashboard/jobs"
import { SchedulesPage } from "@/components/dashboard/schedules"
import { WebhooksPage } from "@/components/dashboard/webhooks"
import { DeadLettersPage } from "@/components/dashboard/dead-letters"
import { TenantsPage } from "@/components/dashboard/tenants"
import { ApiKeysPage } from "@/components/dashboard/api-keys"
import { SettingsPage } from "@/components/dashboard/settings"
import { JobDetailModal } from "@/components/dashboard/job-detail-modal"

const nav = [
  { key: "Overview", label: "Overview", href: "/dashboard", icon: Gauge },
  { key: "Jobs", label: "Jobs", href: "/dashboard/jobs", icon: ListChecks },
  { key: "Schedules", label: "Schedules", href: "/dashboard/schedules", icon: Clock3 },
  { key: "Webhooks", label: "Webhooks", href: "/dashboard/webhooks", icon: Webhook },
  { key: "Dead letters", label: "Dead letters", href: "/dashboard/dead-letters", icon: AlertTriangle },
  { key: "Tenants", label: "Workspaces", href: "/dashboard/tenants", icon: Building2 },
] as const

const systemNav = [
  { key: "Settings", label: "Settings", href: "/dashboard/settings", icon: Settings2 },
  { key: "API Keys", label: "API keys", href: "/dashboard/api-keys", icon: KeyRound },
] as const

function WorkspaceSwitcher() {
  const { tenants, tenantId, tenant, setTenantId, loading } = useWorkspace()
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button onClick={() => setOpen(value => !value)} aria-expanded={open} aria-label="Switch workspace"
        className="flex w-full items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-left hover:bg-[var(--muted)]">
        <span className={`size-2 shrink-0 rounded-full ${tenantId ? "bg-[var(--success)]" : "bg-[var(--muted-foreground)]/50"}`} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold text-[var(--foreground)]">{loading ? "Loading…" : tenant?.name ?? "No workspace"}</span>
          <span className="block text-[10px] uppercase tracking-wide text-[var(--muted-foreground)]">Workspace</span>
        </span>
        <ChevronDown className="size-3.5 text-[var(--muted-foreground)]" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <ul className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-auto rounded-lg border border-[var(--border)] bg-[var(--card)] p-1 shadow-lg">
            {tenants.length === 0 && <li className="px-2 py-1.5 text-xs text-[var(--muted-foreground)]">No workspaces</li>}
            {tenants.map(item => (
              <li key={item.id}>
                <button onClick={() => { setTenantId(item.id); setOpen(false) }}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs ${item.id === tenantId ? "bg-[var(--primary)]/10 font-semibold text-[var(--primary)]" : "text-[var(--foreground)] hover:bg-[var(--muted)]"}`}>
                  <span className="min-w-0 flex-1 truncate">{item.name}</span>
                  <span className="text-[10px] uppercase text-[var(--muted-foreground)]">{item.status}</span>
                </button>
              </li>
            ))}
            <li className="mt-1 border-t border-[var(--border)] pt-1">
              <Link href="/dashboard/tenants" onClick={() => setOpen(false)} className="block rounded-md px-2 py-1.5 text-xs font-medium text-[var(--primary)] hover:bg-[var(--muted)]">Manage workspaces…</Link>
            </li>
          </ul>
        </>
      )}
    </div>
  )
}

function Sidebar({ active, isOpen, onClose }: { active: string; isOpen: boolean; onClose: () => void }) {
  const itemClass = (selected: boolean) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${selected ? "bg-[var(--primary)]/10 font-semibold text-[var(--primary)]" : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"}`
  return (
    <>
      <div className={`fixed inset-0 z-40 bg-[#101828]/50 transition-opacity md:hidden ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={onClose} />
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col border-r border-[var(--border)] bg-[var(--card)] p-4 transition-transform md:static md:translate-x-0 ${isOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-1 py-2">
          <Link href="/dashboard" onClick={onClose} className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-[var(--primary)] text-sm font-bold text-white">N</span>
            <span>
              <span className="block font-display text-sm font-bold tracking-[0.14em] text-[var(--foreground)]">NEXUS</span>
              <span className="block text-[9px] tracking-[0.2em] text-[var(--muted-foreground)]">CORE OPS</span>
            </span>
          </Link>
          <button onClick={onClose} aria-label="Close menu" className="rounded-md p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)] md:hidden"><X className="size-5" /></button>
        </div>
        <div className="my-4"><WorkspaceSwitcher /></div>
        <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">Workspace</p>
        <nav className="flex flex-col gap-0.5" aria-label="Primary">
          {nav.map(item => (
            <Link key={item.key} href={item.href} onClick={onClose} aria-current={active === item.key ? "page" : undefined} className={itemClass(active === item.key)}>
              <item.icon className="size-4" />{item.label}
            </Link>
          ))}
        </nav>
        <p className="mt-6 px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">System</p>
        <nav className="flex flex-col gap-0.5" aria-label="System">
          {systemNav.map(item => (
            <Link key={item.key} href={item.href} onClick={onClose} aria-current={active === item.key ? "page" : undefined} className={itemClass(active === item.key)}>
              <item.icon className="size-4" />{item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto rounded-xl border border-[var(--border)] bg-[var(--muted)]/50 p-3">
          <p className="text-[11px] font-semibold text-[var(--foreground)]">Self-hosted operations</p>
          <p className="mt-1 text-[11px] leading-4 text-[var(--muted-foreground)]">Jobs run on your NEXUS CORE backend. Sessions use a secure HTTP-only cookie.</p>
        </div>
      </aside>
    </>
  )
}

function Topbar({ title, user, onMenu }: { title: string; user: { fullName: string; email: string }; onMenu: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--background)]/90 px-4 backdrop-blur md:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button onClick={onMenu} aria-label="Open menu" className="rounded-md p-2 text-[var(--muted-foreground)] hover:bg-[var(--muted)] md:hidden"><Menu className="size-5" /></button>
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--muted-foreground)]">Operations workspace</p>
          <h1 className="truncate font-display text-lg font-semibold text-[var(--foreground)]">{title}</h1>
        </div>
      </div>
      <div className="relative flex items-center gap-2">
        <span className="hidden items-center gap-1.5 rounded-full border border-[var(--border)] px-2.5 py-1 text-[11px] text-[var(--muted-foreground)] sm:flex">
          <span className="size-1.5 rounded-full bg-[var(--success)]" /> API connected
        </span>
        <button onClick={() => setMenuOpen(value => !value)} aria-label={`Account menu for ${user.fullName}`} aria-expanded={menuOpen}
          className="grid size-9 place-items-center rounded-full bg-[var(--primary)] text-xs font-semibold text-white">
          {user.fullName.split(/\s+/).map(part => part[0]).slice(0, 2).join("").toUpperCase()}
        </button>
        {menuOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
            <div className="absolute right-0 top-full z-20 mt-2 w-56 rounded-lg border border-[var(--border)] bg-[var(--card)] p-1 shadow-lg">
              <div className="px-2 py-2">
                <p className="truncate text-sm font-medium text-[var(--foreground)]">{user.fullName}</p>
                <p className="truncate text-xs text-[var(--muted-foreground)]">{user.email}</p>
              </div>
              <Link href="/dashboard/settings" onClick={() => setMenuOpen(false)} className="block rounded-md px-2 py-1.5 text-sm text-[var(--foreground)] hover:bg-[var(--muted)]">Settings</Link>
            </div>
          </>
        )}
      </div>
    </header>
  )
}

const titles: Record<string, string> = { Overview: "Overview", Jobs: "Jobs", Schedules: "Schedules", Webhooks: "Webhooks", "Dead letters": "Dead letters", Tenants: "Workspaces", Settings: "Settings", "API Keys": "API keys" }

export default function Dashboard({ user, initialActive = "Overview" }: { user: { id?: string; fullName: string; email: string }; initialActive?: string }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [detailJobId, setDetailJobId] = useState<string>()
  const [reloadKey, setReloadKey] = useState(0)
  const active = initialActive
  const pathname = usePathname()

  useEffect(() => { setSidebarOpen(false) }, [pathname])

  const page = (() => {
    switch (active) {
      case "Jobs": return <JobsPage key={reloadKey} />
      case "Schedules": return <SchedulesPage key={reloadKey} />
      case "Webhooks": return <WebhooksPage key={reloadKey} />
      case "Dead letters": return <DeadLettersPage key={reloadKey} />
      case "Tenants": return <TenantsPage key={reloadKey} />
      case "API Keys": return <ApiKeysPage key={reloadKey} />
      case "Settings": return <SettingsPage user={user} key={reloadKey} />
      default: return <OverviewPage onOpenJob={setDetailJobId} key={reloadKey} />
    }
  })()

  return (
    <WorkspaceProvider>
      <div className="light flex min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        <Sidebar active={active} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar title={titles[active] ?? active} user={user} onMenu={() => setSidebarOpen(true)} />
          <main className="min-w-0 flex-1 p-4 md:p-8">{page}</main>
        </div>
      </div>
      <JobDetailModal isOpen={Boolean(detailJobId)} onClose={() => setDetailJobId(undefined)} jobId={detailJobId} onChanged={() => setReloadKey(key => key + 1)} />
    </WorkspaceProvider>
  )
}
