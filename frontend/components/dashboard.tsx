"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  AlertTriangle, Building2, ChevronDown, ChevronLeft, ChevronRight, Clock3, Gauge, KeyRound, ListChecks,
  LogOut, Menu, Settings2, Webhook, X,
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
import { TenantModal } from "@/components/dashboard/tenant-modal"
import { OnboardingAnimation, AppLoader } from "@/components/dashboard/onboarding"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"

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

function SidebarContent({ active, onClose, collapsed }: { active: string; onClose?: () => void; collapsed?: boolean }) {
  const itemClass = (selected: boolean) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${selected ? "bg-[var(--primary)]/10 font-semibold text-[var(--primary)]" : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"}`
  const collapsedItemClass = (selected: boolean) =>
    `flex items-center justify-center rounded-lg px-3 py-2.5 text-sm transition ${selected ? "bg-[var(--primary)]/10" : "text-[var(--muted-foreground)] hover:bg-[var(--muted)]"}`
  return (
    <>
      <div className={`flex items-center justify-between ${collapsed ? 'justify-center py-4' : 'px-1 py-2'}`}>
        <Link href="/dashboard" onClick={onClose} className="flex items-center gap-2.5">
          <img src="/logo.png" alt="NEXUS CORE" className={`rounded-lg ${collapsed ? 'size-10' : 'size-8'}`} />
          {!collapsed && (
            <span>
              <span className="block font-display text-sm font-bold tracking-[0.14em] text-[var(--foreground)]">NEXUS</span>
              <span className="block text-[9px] tracking-[0.2em] text-[var(--muted-foreground)]">CORE OPS</span>
            </span>
          )}
        </Link>
        {onClose && (
          <button onClick={onClose} aria-label="Close menu" className="rounded-md p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)]">
            <X className="size-5" />
          </button>
        )}
      </div>
      {!collapsed && <div className="my-4"><WorkspaceSwitcher /></div>}
      {!collapsed && <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">Workspace</p>}
      <nav className="flex flex-col gap-0.5" aria-label="Primary">
        {nav.map(item => (
          <Link 
            key={item.key} 
            href={item.href} 
            onClick={onClose} 
            aria-current={active === item.key ? "page" : undefined} 
            className={collapsed ? collapsedItemClass(active === item.key) : itemClass(active === item.key)}
            title={collapsed ? item.label : undefined}
          >
            <item.icon className="size-4" />
            {!collapsed && item.label}
          </Link>
        ))}
      </nav>
      {!collapsed && <p className="mt-6 px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">System</p>}
      <nav className="flex flex-col gap-0.5" aria-label="System">
        {systemNav.map(item => (
          <Link 
            key={item.key} 
            href={item.href} 
            onClick={onClose} 
            aria-current={active === item.key ? "page" : undefined} 
            className={collapsed ? collapsedItemClass(active === item.key) : itemClass(active === item.key)}
            title={collapsed ? item.label : undefined}
          >
            <item.icon className="size-4" />
            {!collapsed && item.label}
          </Link>
        ))}
      </nav>
      {collapsed && (
        <div className="mt-4 flex flex-col items-center gap-2 py-2">
          <ThemeToggle collapsed={true} />
        </div>
      )}
      {!collapsed && (
        <div className="mt-auto space-y-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/50 p-3">
            <p className="text-[11px] font-semibold text-[var(--foreground)]">Secure Operations</p>
            <p className="mt-1 text-[11px] leading-4 text-[var(--muted-foreground)]">Your jobs execute on a secure, self-hosted infrastructure with end-to-end encryption.</p>
          </div>
          <div className="flex justify-center">
            <ThemeToggle collapsed={false} />
          </div>
        </div>
      )}
    </>
  )
}

function MobileSidebar({ active, isOpen, onClose }: { active: string; isOpen: boolean; onClose: () => void }) {
  return (
    <>
      <div className={`fixed inset-0 z-40 bg-[#101828]/50 transition-opacity ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={onClose} />
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-[var(--border)] bg-[var(--card)] p-4 transition-transform ${isOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <SidebarContent active={active} onClose={onClose} />
      </aside>
    </>
  )
}

function DesktopSidebar({ active, collapsed, onToggleCollapse }: { active: string; collapsed: boolean; onToggleCollapse: () => void }) {
  return (
    <aside className={`hidden md:flex fixed left-0 top-0 h-screen flex-shrink-0 flex-col border-r border-[var(--border)] bg-[var(--card)] z-20 transition-all duration-300 ${collapsed ? 'w-20' : 'w-[248px]'} ${collapsed ? 'px-2 overflow-x-hidden' : 'p-4'}`}>
      <SidebarContent active={active} collapsed={collapsed} />
    </aside>
  )
}

function Topbar({ title, user, onMenu }: { title: string; user: { fullName: string; email: string }; onMenu: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [showLogoutModal, setShowLogoutModal] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const signOut = async () => {
    setSigningOut(true)
    try { 
      const { logoutUser } = await import("@/app/actions/auth")
      await logoutUser()
      window.location.href = "/login"
    } finally { setSigningOut(false) }
  }

  return (
    <>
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
            <span className="size-1.5 rounded-full bg-[var(--success)]" /> System operational
          </span>
          <button onClick={() => setShowLogoutModal(true)} aria-label="Sign out"
            className="rounded-md p-2 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] transition-colors">
            <LogOut className="size-5" />
          </button>
        </div>
      </header>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <>
          <div className="fixed inset-0 z-50 bg-[#101828]/50 backdrop-blur-sm" onClick={() => setShowLogoutModal(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-xl">
              <div className="flex items-start gap-4">
                <div className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--warning)]/10 text-[var(--warning)]">
                  <AlertTriangle className="size-6" />
                </div>
                <div className="flex-1">
                  <h3 className="font-display text-lg font-semibold text-[var(--foreground)]">Sign out</h3>
                  <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                    Are you sure you want to sign out? You will need to sign in again to access your workspace.
                  </p>
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <Button variant="ghost" onClick={() => setShowLogoutModal(false)}>Cancel</Button>
                <Button variant="destructive" onClick={() => { setShowLogoutModal(false); signOut() }} disabled={signingOut}>
                  {signingOut ? "Signing out…" : "Sign out"}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  )
}

const titles: Record<string, string> = { Overview: "Overview", Jobs: "Jobs", Schedules: "Schedules", Webhooks: "Webhooks", "Dead letters": "Dead letters", Tenants: "Workspaces", Settings: "Settings", "API Keys": "API keys" }

function DashboardContent({ user, initialActive, children }: { user: { id?: string; fullName: string; email: string }; initialActive: string; children?: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [detailJobId, setDetailJobId] = useState<string>()
  const [reloadKey, setReloadKey] = useState(0)
  const [showOnboardingAnimation, setShowOnboardingAnimation] = useState(false)
  const [showTenantModal, setShowTenantModal] = useState(false)
  const [onboardingTriggered, setOnboardingTriggered] = useState(false)
  const pathname = usePathname()
  const { needsOnboarding, reload, tenants } = useWorkspace()

  // Derive active state from pathname
  const getActiveFromPath = () => {
    if (pathname === "/dashboard") return "Overview"
    if (pathname === "/dashboard/jobs") return "Jobs"
    if (pathname === "/dashboard/schedules") return "Schedules"
    if (pathname === "/dashboard/webhooks") return "Webhooks"
    if (pathname === "/dashboard/dead-letters") return "Dead letters"
    if (pathname === "/dashboard/tenants") return "Tenants"
    if (pathname === "/dashboard/settings") return "Settings"
    if (pathname === "/dashboard/api-keys") return "API Keys"
    return initialActive
  }
  
  const active = getActiveFromPath()

  useEffect(() => { setSidebarOpen(false) }, [pathname])

  useEffect(() => {
    if (needsOnboarding && !onboardingTriggered && tenants.length === 0) {
      setOnboardingTriggered(true)
      setShowOnboardingAnimation(true)
    }
  }, [needsOnboarding, onboardingTriggered, tenants.length])

  const handleOnboardingComplete = () => {
    setShowOnboardingAnimation(false)
    setShowTenantModal(true)
  }

  const handleTenantCreated = () => {
    setShowTenantModal(false)
    void reload()
  }

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed(prev => !prev)
  }

  const page = children || (() => {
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
    <>
      {showOnboardingAnimation && <OnboardingAnimation onComplete={handleOnboardingComplete} />}
      <TenantModal 
        isOpen={showTenantModal} 
        onClose={() => setShowTenantModal(false)} 
        onSuccess={handleTenantCreated}
        isOnboarding={true}
      />
      <div className="flex min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        <DesktopSidebar active={active} collapsed={sidebarCollapsed} onToggleCollapse={toggleSidebarCollapse} />
        <MobileSidebar active={active} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className={`flex min-w-0 flex-1 flex-col transition-all duration-300 ${!sidebarCollapsed ? 'md:ml-[248px]' : 'md:ml-20'}`}>
          <Topbar title={titles[active] ?? active} user={user} onMenu={() => setSidebarOpen(true)} />
          <main className="min-w-0 flex-1 p-4 md:p-8 w-full">{page}</main>
        </div>
        <button 
          onClick={toggleSidebarCollapse}
          className="hidden md:flex fixed left-0 top-16 z-30 size-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] transition-all duration-300 shadow-lg"
          style={{ left: sidebarCollapsed ? '64px' : '232px' }}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {sidebarCollapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </button>
      </div>
      <JobDetailModal isOpen={Boolean(detailJobId)} onClose={() => setDetailJobId(undefined)} jobId={detailJobId} onChanged={() => setReloadKey(key => key + 1)} />
    </>
  )
}

export default function Dashboard({ user, initialActive = "Overview", children }: { user: { id?: string; fullName: string; email: string }; initialActive?: string; children?: React.ReactNode }) {
  return (
    <WorkspaceProvider>
      <DashboardContent user={user} initialActive={initialActive ?? "Overview"} children={children} />
    </WorkspaceProvider>
  )
}
