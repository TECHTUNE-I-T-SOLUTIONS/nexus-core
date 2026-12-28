import { proxy } from "../_proxy"
import { cookies } from "next/headers"
export async function GET(request: Request) {
  const tenantId = new URL(request.url).searchParams.get("tenantId")
  if (!tenantId) return Response.json({ error: "A workspace must be selected" }, { status: 400 })
  const token = (await cookies()).get("nexus_token")?.value
  if (!token) return Response.json({ error: "Not authenticated" }, { status: 401 })
  const base = process.env.NEXUS_API_URL || "http://localhost:8080"
  const tenantsResponse = await fetch(new URL("/api/v1/auth/me/tenants", base), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => null)
  if (!tenantsResponse?.ok) return Response.json({ error: "Unable to verify workspace membership" }, { status: tenantsResponse?.status || 502 })
  const tenants = await tenantsResponse.json() as Array<{ id: string }>
  if (!tenants.some(tenant => tenant.id === tenantId)) return Response.json({ error: "Workspace access denied" }, { status: 403 })
  return proxy(request, "/api/v1/api-keys")
}
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as Record<string, unknown>
  if (typeof body.tenantId !== "string") return Response.json({ error: "A workspace must be selected" }, { status: 400 })
  if (!Array.isArray(body.scopes) || !body.scopes.every(scope => typeof scope === "string")) return Response.json({ error: "Invalid API key scopes" }, { status: 400 })
  const token = (await cookies()).get("nexus_token")?.value
  if (!token) return Response.json({ error: "Not authenticated" }, { status: 401 })
  const base = process.env.NEXUS_API_URL || "http://localhost:8080"
  const tenantsResponse = await fetch(new URL("/api/v1/auth/me/tenants", base), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => null)
  if (!tenantsResponse?.ok) return Response.json({ error: "Unable to verify workspace membership" }, { status: tenantsResponse?.status || 502 })
  const tenants = await tenantsResponse.json() as Array<{ id: string }>
  if (!tenants.some(tenant => tenant.id === body.tenantId)) return Response.json({ error: "Workspace access denied" }, { status: 403 })
  const headers = new Headers(request.headers)
  headers.set("Content-Type", "application/json")
  return proxy(new Request(request.url, { method: request.method, headers, body: JSON.stringify(body) }), "/api/v1/api-keys")
}
