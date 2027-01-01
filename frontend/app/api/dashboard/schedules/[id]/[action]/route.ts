import { proxy } from "../../../_proxy"
import { cookies } from "next/headers"
type Context = { params: Promise<{ id: string; action: string }> }
export async function POST(request: Request, context: Context) {
  const { id, action } = await context.params
  if (action !== "pause" && action !== "resume" && action !== "trigger") return Response.json({ error: "Unsupported action" }, { status: 404 })
  const token = (await cookies()).get("nexus_token")?.value
  if (!token) return Response.json({ error: "Not authenticated" }, { status: 401 })
  const current = await fetch(new URL(`/api/v1/schedules/${id}`, process.env.NEXUS_API_URL || "http://localhost:8080"), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => null)
  if (!current?.ok) return Response.json({ error: "Schedule not found or access denied" }, { status: current?.status || 502 })
  const resource = await current.json() as { tenantId: string }
  const tenants = await fetch(new URL("/api/v1/auth/me/tenants", process.env.NEXUS_API_URL || "http://localhost:8080"), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => null)
  if (!tenants?.ok || !(await tenants.json() as Array<{ id: string }>).some(tenant => tenant.id === resource.tenantId)) return Response.json({ error: "Workspace access denied" }, { status: 403 })
  return proxy(request, `/api/v1/schedules/${id}/${action}`)
}
