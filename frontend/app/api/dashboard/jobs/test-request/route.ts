import { proxy } from "../../_proxy"

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as Record<string, unknown>
  if (typeof body.tenantId !== "string") return Response.json({ error: "Select a workspace before testing" }, { status: 400 })
  const headers = new Headers(request.headers)
  headers.set("Content-Type", "application/json")
  return proxy(new Request(request.url, { method: request.method, headers, body: JSON.stringify(body) }), "/api/v1/jobs/test-request")
}
