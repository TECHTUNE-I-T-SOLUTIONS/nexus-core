import { proxy } from "../../_proxy"
import { cookies } from "next/headers"
type Context = { params: Promise<{ id: string }> }
const API_URL = process.env.NEXUS_API_URL || "http://localhost:8080"
async function scopedProxy(request: Request, id: string) {
  const token = (await cookies()).get("nexus_token")?.value
  if (!token) return Response.json({ error: "Not authenticated" }, { status: 401 })
  const current = await fetch(new URL(`/api/v1/webhook-endpoints/${id}`, API_URL), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => null)
  if (!current?.ok) return Response.json({ error: "Webhook not found or access denied" }, { status: current?.status || 502 })
  const resource = await current.json() as { tenantId: string }
  const tenants = await fetch(new URL("/api/v1/auth/me/tenants", API_URL), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => null)
  if (!tenants?.ok || !(await tenants.json() as Array<{ id: string }>).some(tenant => tenant.id === resource.tenantId)) return Response.json({ error: "Workspace access denied" }, { status: 403 })
  return proxy(request, `/api/v1/webhook-endpoints/${id}`)
}
export async function GET(request: Request, context: Context) { return scopedProxy(request, (await context.params).id) }
export async function PUT(request: Request, context: Context) { return scopedProxy(request, (await context.params).id) }
export async function DELETE(request: Request, context: Context) { return scopedProxy(request, (await context.params).id) }
