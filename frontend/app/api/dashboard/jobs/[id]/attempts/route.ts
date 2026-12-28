import { proxy } from "../../../_proxy"
import { cookies } from "next/headers"
type Context = { params: Promise<{ id: string }> }
export async function GET(request: Request, context: Context) {
  const id = (await context.params).id
  const token = (await cookies()).get("nexus_token")?.value
  if (!token) return Response.json({ error: "Not authenticated" }, { status: 401 })
  const base = process.env.NEXUS_API_URL || "http://localhost:8080"
  const job = await fetch(new URL(`/api/v1/jobs/${id}`, base), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => null)
  if (!job?.ok) return Response.json({ error: "Job not found" }, { status: job?.status || 502 })
  const resource = await job.json() as { tenantId: string }
  const tenants = await fetch(new URL("/api/v1/auth/me/tenants", base), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => null)
  if (!tenants?.ok || !(await tenants.json() as Array<{ id: string }>).some(tenant => tenant.id === resource.tenantId)) return Response.json({ error: "Workspace access denied" }, { status: 403 })
  return proxy(request, `/api/v1/jobs/${id}/attempts`)
}
