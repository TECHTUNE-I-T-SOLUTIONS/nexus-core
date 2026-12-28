"use client"

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { fetchTenants, type Tenant } from "@/lib/api-client"

interface WorkspaceValue {
  tenants: Tenant[]
  tenantId: string
  tenant?: Tenant
  loading: boolean
  error: string
  setTenantId: (id: string) => void
  reload: () => Promise<void>
}

const WorkspaceContext = createContext<WorkspaceValue | null>(null)
const STORAGE_KEY = "nexus.workspace"

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [tenantId, setTenantIdState] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const reload = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const items = await fetchTenants()
      setTenants(items)
      setTenantIdState(current => {
        const stored = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null
        const preferred = current || stored
        if (preferred && items.some(tenant => tenant.id === preferred)) return preferred
        return items[0]?.id ?? ""
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load workspaces")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void reload() }, [reload])

  const setTenantId = useCallback((id: string) => {
    setTenantIdState(id)
    if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, id)
  }, [])

  const value = useMemo<WorkspaceValue>(() => ({
    tenants, tenantId, tenant: tenants.find(tenant => tenant.id === tenantId),
    loading, error, setTenantId, reload,
  }), [tenants, tenantId, loading, error, setTenantId, reload])

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext)
  if (!value) throw new Error("useWorkspace must be used inside WorkspaceProvider")
  return value
}
