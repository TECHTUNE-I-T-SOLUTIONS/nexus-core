import { proxy } from "../../_proxy"
import { cookies } from "next/headers"
type Context = { params: Promise<{ id: string }> }
export async function DELETE(request: Request, context: Context) {
  const token = (await cookies()).get("nexus_token")?.value
  if (!token) return Response.json({ error: "Not authenticated" }, { status: 401 })
  const base = process.env.NEXUS_API_URL || "http://localhost:8080"
  const id = (await context.params).id
  const selectedTenant = new URL(request.url).searchParams.get("tenantId")
  if (!selectedTenant) return Response.json({ error: "Select a workspace" }, { status: 400 })
  const responses = await Promise.all([
    fetch(new URL(`/api/v1/api-keys?tenantId=${encodeURIComponent(selectedTenant)}`, base), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }),
    fetch(new URL("/api/v1/auth/me/tenants", base), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }),
  ]).catch(() => null)
  if (!responses?.[0].ok || !responses[1].ok) return Response.json({ error: "Unable to verify API key access" }, { status: 502 })
  const [keys, tenants] = await Promise.all([responses[0].json(), responses[1].json()]) as [Array<{ id: string; tenantId: string }>, Array<{ id: string }>]
  const key = keys.find(item => item.id === id)
  if (!key) return Response.json({ error: "API key not found" }, { status: 404 })
  if (!tenants.some(tenant => tenant.id === selectedTenant) || key.tenantId !== selectedTenant) return Response.json({ error: "Workspace access denied" }, { status: 403 })
  return proxy(request, `/api/v1/api-keys/${id}`)
}
