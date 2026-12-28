import { tenantProxy } from "../_scoped"

export async function GET(request: Request) {
  const tenantId = new URL(request.url).searchParams.get("tenantId")
  if (!tenantId) return Response.json({ error: "A workspace must be selected" }, { status: 400 })
  return tenantProxy(request, "/api/v1/webhook-deliveries", tenantId, "GET")
}
