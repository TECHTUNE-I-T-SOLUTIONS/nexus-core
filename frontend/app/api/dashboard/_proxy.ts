import { cookies } from "next/headers"
import { NextResponse } from "next/server"

const API_URL = process.env.NEXUS_API_URL || "http://localhost:8080"

export async function proxy(request: Request, path: string) {
  const token = (await cookies()).get("nexus_token")?.value
  if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
  const incoming = new URL(request.url)
  
  // Read body once and store it
  let bodyText: string | null = null
  if (request.method !== "GET" && request.method !== "DELETE") {
    bodyText = await request.text()
  }
  
  if (path === "/api/v1/auth/create-tenant") {
    const body = JSON.parse(bodyText || "{}") as Record<string, unknown>
    if (typeof body.tenantName !== "string" || body.tenantName.trim().length < 2 || body.tenantName.trim().length > 100) return NextResponse.json({ error: "Workspace name must be between 2 and 100 characters" }, { status: 400 })
  }
  if (path === "/api/v1/jobs/test-request") {
    const body = JSON.parse(bodyText || "{}") as Record<string, unknown>
    const tenantsResponse = await fetch(new URL("/api/v1/auth/me/tenants", API_URL), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => null)
    if (!tenantsResponse?.ok) return NextResponse.json({ error: "Unable to verify workspace membership" }, { status: tenantsResponse?.status || 502 })
    const tenants = await tenantsResponse.json() as Array<{ id: string }>
    if (typeof body.tenantId !== "string" || !tenants.some(tenant => tenant.id === body.tenantId)) return NextResponse.json({ error: "Choose a workspace you can access" }, { status: 403 })
  }
  if (path === "/api/v1/jobs" || path === "/api/v1/schedules" || path === "/api/v1/webhook-endpoints") {
    const tenantsResponse = await fetch(new URL("/api/v1/auth/me/tenants", API_URL), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => null)
    if (!tenantsResponse?.ok) return NextResponse.json({ error: "Unable to verify workspace membership" }, { status: tenantsResponse?.status || 502 })
    const tenants = await tenantsResponse.json() as Array<{ id: string }>
    if (incoming.searchParams.has("tenantId")) {
      if (!tenants.some(tenant => tenant.id === incoming.searchParams.get("tenantId"))) return NextResponse.json({ error: "Workspace access denied" }, { status: 403 })
    } else if (request.method !== "GET" && tenants.length !== 1) {
      return NextResponse.json({ error: tenants.length ? "Select a workspace before creating this resource" : "Create or join a workspace before creating this resource" }, { status: 409 })
    }
    // Allow fetching by scheduleId without requiring tenantId (backend handles authorization)
    if (request.method === "GET" && !incoming.searchParams.has("tenantId") && !incoming.searchParams.has("scheduleId") && tenants.length !== 1) return Response.json({ error: "Select a workspace to view these resources" }, { status: 409 })
    if (request.method !== "GET" && tenants.length === 1) {
      const body = JSON.parse(bodyText || "{}") as Record<string, unknown>
      body.tenantId = tenants[0].id
      bodyText = JSON.stringify(body)
    }
  }
  const url = new URL(path, API_URL)
  incoming.searchParams.forEach((value, key) => url.searchParams.set(key, value))
  try {
    const upstream = await fetch(url, {
      method: request.method,
      headers: { Authorization: `Bearer ${token}`, ...(request.method !== "GET" && request.method !== "DELETE" ? { "Content-Type": "application/json" } : {}) },
      body: bodyText,
      cache: "no-store",
    })
    const body = await upstream.text()
    if (!upstream.ok) console.error(`[dashboard proxy] ${request.method} ${path} returned ${upstream.status}: ${body.slice(0, 1000)}`)
    return new NextResponse(body || null, { status: upstream.status, headers: { "Content-Type": upstream.headers.get("Content-Type") || "application/json", "Cache-Control": "no-store" } })
  } catch {
    return NextResponse.json({ error: "The backend service is unavailable" }, { status: 502 })
  }
}

