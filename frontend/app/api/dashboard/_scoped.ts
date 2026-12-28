import { cookies } from "next/headers"
import { proxy } from "./_proxy"

const API_URL = process.env.NEXUS_API_URL || "http://localhost:8080"

async function getUserTenantIds(token: string): Promise<string[] | null> {
  const response = await fetch(new URL("/api/v1/auth/me/tenants", API_URL), {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  }).catch(() => null)
  if (!response?.ok) return null
  const tenants = await response.json() as Array<{ id: string }>
  return tenants.map(tenant => tenant.id)
}

/**
 * Proxies a request only when the signed-in user belongs to the workspace that
 * owns the resource. `lookupPath` is the backend path that returns the resource
 * (it must expose a `tenantId` field).
 */
export async function scopedProxy(request: Request, path: string, lookupPath: string, method = request.method) {
  const token = (await cookies()).get("nexus_token")?.value
  if (!token) return Response.json({ error: "Not authenticated" }, { status: 401 })
  const resourceResponse = await fetch(new URL(lookupPath, API_URL), {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  }).catch(() => null)
  if (!resourceResponse?.ok) return Response.json({ error: "Resource not found or access denied" }, { status: resourceResponse?.status || 502 })
  const resource = await resourceResponse.json() as { tenantId?: string }
  const tenantIds = await getUserTenantIds(token)
  if (!tenantIds) return Response.json({ error: "Unable to verify workspace membership" }, { status: 502 })
  if (!resource.tenantId || !tenantIds.includes(resource.tenantId)) return Response.json({ error: "Workspace access denied" }, { status: 403 })
  const forwarded = new Request(request.url, {
    method,
    headers: request.headers,
    body: method === "GET" || method === "DELETE" ? undefined : await request.text(),
  })
  return proxy(forwarded, path)
}

/** Proxies a request scoped to one of the user's own workspaces. */
export async function tenantProxy(request: Request, path: string, tenantId: string, method = request.method) {
  const token = (await cookies()).get("nexus_token")?.value
  if (!token) return Response.json({ error: "Not authenticated" }, { status: 401 })
  const tenantIds = await getUserTenantIds(token)
  if (!tenantIds) return Response.json({ error: "Unable to verify workspace membership" }, { status: 502 })
  if (!tenantIds.includes(tenantId)) return Response.json({ error: "Workspace access denied" }, { status: 403 })
  const forwarded = new Request(request.url, {
    method,
    headers: request.headers,
    body: method === "GET" || method === "DELETE" ? undefined : await request.text(),
  })
  return proxy(forwarded, path)
}
